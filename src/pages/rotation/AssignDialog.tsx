import { TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Modal } from '../../components/Modal'
import { findConflicts } from '../../domain/conflicts'
import { roleLabels } from '../../domain/labels'
import { missionDue } from '../../domain/schedule'
import type { Mission } from '../../domain/types'
import { addMinutes, dateInputValue, formatHour, timeInputValue, toZonedIso } from '../../lib/time'
import type { RotationView } from '../../store/selectors'
import { useRelais } from '../../store/useRelais'

interface AssignDialogProps {
  mission: Mission
  view: RotationView
  onClose: () => void
}

function suggestedStart(mission: Mission, view: RotationView, now: string) {
  if (mission.start) return mission.start
  const previous = view.missions
    .filter((earlier) => earlier.order < mission.order && earlier.end)
    .at(-1)
  return previous?.end ?? view.departure?.checkOut ?? now
}

export function AssignDialog({ mission, view, onClose }: AssignDialogProps) {
  const { state, dispatch, currentPerson, notify } = useRelais()
  const timeZone = view.property.timeZone
  const template = view.property.steps.find((step) => step.kind === mission.kind)
  const start = suggestedStart(mission, view, state.clock)
  const end = mission.end ?? addMinutes(start, template?.durationMinutes ?? 30)

  const [assigneeId, setAssigneeId] = useState(mission.assigneeId ?? '')
  const [day, setDay] = useState(dateInputValue(start, timeZone))
  const [startTime, setStartTime] = useState(timeInputValue(start, timeZone))
  const [endTime, setEndTime] = useState(timeInputValue(end, timeZone))
  const [dueTime, setDueTime] = useState(
    timeInputValue(missionDue(mission, view.arrival.checkIn), timeZone),
  )
  const [error, setError] = useState<string | null>(null)

  const slotStart = toZonedIso(day, startTime, timeZone)
  const slotEnd = toZonedIso(day, endTime, timeZone)
  const conflicts =
    assigneeId && endTime > startTime
      ? findConflicts(state.missions, {
          missionId: mission.id,
          assigneeId,
          start: slotStart,
          end: slotEnd,
        })
      : []
  const assigneeName = state.people.find((person) => person.id === assigneeId)?.name

  function propertyNameOf(rotationId: string) {
    const rotation = state.rotations.find((turnover) => turnover.id === rotationId)
    return state.properties.find((property) => property.id === rotation?.propertyId)?.name
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!assigneeId) {
      setError('Choisissez la personne qui intervient.')
      return
    }
    if (endTime <= startTime) {
      setError('L’heure de fin doit suivre l’heure de début.')
      return
    }

    dispatch({
      type: 'mission/assign',
      missionId: mission.id,
      assigneeId,
      start: slotStart,
      end: slotEnd,
      due: toZonedIso(day, dueTime, timeZone),
      actorId: currentPerson.id,
    })
    notify(
      assigneeId === currentPerson.id
        ? `${mission.label} planifié de ${startTime} à ${endTime}.`
        : `${mission.label} proposé à ${assigneeName}, en attente de sa confirmation.`,
    )
    onClose()
  }

  return (
    <Modal
      title={`Attribuer : ${mission.label}`}
      description={`${view.property.name}, arrivée à ${timeInputValue(view.arrival.checkIn, timeZone)}`}
      onClose={onClose}
    >
      <form className="form" onSubmit={handleSubmit} noValidate>
        <label className="field">
          Intervenant
          <select
            name="assignee"
            autoComplete="off"
            value={assigneeId}
            onChange={(event) => setAssigneeId(event.target.value)}
          >
            <option value="">Choisir une personne</option>
            {state.people.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name} ({roleLabels[person.role].toLowerCase()})
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          Date
          <input
            type="date"
            name="day"
            autoComplete="off"
            value={day}
            onChange={(event) => setDay(event.target.value)}
          />
        </label>

        <div className="form__row">
          <label className="field">
            Début
            <input
              type="time"
              name="start"
              autoComplete="off"
              value={startTime}
              onChange={(event) => setStartTime(event.target.value)}
            />
          </label>
          <label className="field">
            Fin
            <input
              type="time"
              name="end"
              autoComplete="off"
              value={endTime}
              onChange={(event) => setEndTime(event.target.value)}
            />
          </label>
          <label className="field">
            Échéance
            <input
              type="time"
              name="due"
              autoComplete="off"
              value={dueTime}
              onChange={(event) => setDueTime(event.target.value)}
            />
          </label>
        </div>

        {conflicts.length > 0 && (
          <div className="conflict-warning" role="status">
            <TriangleAlert size={18} aria-hidden="true" />
            <div>
              <p>
                <strong>Chevauchement de planning.</strong> {assigneeName} intervient déjà :
              </p>
              <ul>
                {conflicts.map((conflict) => (
                  <li key={conflict.id}>
                    {conflict.label} à {propertyNameOf(conflict.rotationId)},{' '}
                    {formatHour(conflict.start!, timeZone)} – {formatHour(conflict.end!, timeZone)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {error && (
          <p className="field__error" role="alert">
            {error}
          </p>
        )}

        <div className="form__actions">
          <button type="button" className="button" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" className="button button--primary">
            {conflicts.length > 0 ? 'Proposer malgré le chevauchement' : 'Proposer la mission'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
