import { ClipboardCopy, Gavel, NotebookPen, ShieldAlert, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '../components/StatusBadge'
import { incidentKindLabels } from '../domain/labels'
import type { HistoryAction } from '../domain/types'
import { formatDay, formatHour } from '../lib/time'
import { canManageProperty, compareArrivals, upcomingArrivals } from '../store/selectors'
import { useRelais } from '../store/useRelais'
import './HandoffPage.css'

const HANDOFF_WINDOW_HOURS = 72
const RECENT_DECISIONS = 8

const decisionActions: HistoryAction[] = [
  'mission_assigned',
  'mission_declined',
  'arrival_changed',
  'incident_updated',
  'incident_closed',
  'booking_cancelled',
]

export function HandoffPage() {
  const { state, dispatch, currentPerson } = useRelais()
  const [draft, setDraft] = useState('')
  const [copyStatus, setCopyStatus] = useState('')
  const watched = upcomingArrivals(state, currentPerson, HANDOFF_WINDOW_HOURS)
    .filter(
      (view) => view.readiness.status === 'at_risk' || view.readiness.status === 'to_organize',
    )
    .sort(compareArrivals)
  const openIncidents = upcomingArrivals(state, currentPerson, HANDOFF_WINDOW_HOURS).flatMap(
    (view) =>
      view.incidents
        .filter((incident) => !incident.closedAt)
        .map((incident) => ({ incident, view })),
  )
  const nameOf = (personId: string) =>
    state.people.find((person) => person.id === personId)?.name ?? 'Personne inconnue'

  const propertyOfRotation = (rotationId: string | null) => {
    const rotation = state.rotations.find((turnover) => turnover.id === rotationId)
    return state.properties.find((property) => property.id === rotation?.propertyId)
  }
  const decisions = state.history
    .filter((event) => decisionActions.includes(event.action))
    .filter((event) => {
      const property = propertyOfRotation(event.rotationId)
      return property && canManageProperty(currentPerson, property.id)
    })
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, RECENT_DECISIONS)

  function summaryText() {
    const lines = ['Passation Rent manager', '', 'Arrivées à surveiller']
    for (const view of watched) {
      const { timeZone } = view.property
      lines.push(
        `- ${formatDay(view.arrival.checkIn, timeZone)} ${formatHour(view.arrival.checkIn, timeZone)}, ${view.property.name} : ${view.readiness.causes.map((cause) => cause.label).join(', ')}`,
      )
    }
    lines.push('', 'Incidents ouverts')
    for (const { incident, view } of openIncidents) {
      lines.push(`- ${view.property.name} : ${incidentKindLabels[incident.kind]}, ${incident.note}`)
    }
    lines.push('', 'Notes')
    for (const note of state.handoffNotes) {
      lines.push(`- ${nameOf(note.authorId)} : ${note.text}`)
    }
    return lines.join('\n')
  }

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(summaryText())
      setCopyStatus('Récapitulatif copié dans le presse-papiers.')
    } catch {
      setCopyStatus('Copie impossible depuis ce navigateur.')
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft.trim()) return
    dispatch({ type: 'handoff/add-note', text: draft.trim(), actorId: currentPerson.id })
    setDraft('')
  }

  return (
    <section className="handoff">
      <header className="handoff__header">
        <div>
          <h1>Passation</h1>
          <p className="handoff__intro">
            Ce qu’il faut savoir pour reprendre la main sur les trois prochains jours.
          </p>
        </div>
        <button type="button" className="button" onClick={copySummary}>
          <ClipboardCopy size={16} aria-hidden="true" />
          Copier le récapitulatif
        </button>
        <p className="handoff__copy-status" role="status">
          {copyStatus}
        </p>
      </header>

      <section className="rotation__panel" aria-labelledby="watched-title">
        <h2 id="watched-title">
          <TriangleAlert size={18} aria-hidden="true" />
          Arrivées à surveiller
        </h2>
        {watched.length === 0 ? (
          <p className="handoff__empty">Aucune arrivée à risque ou à organiser.</p>
        ) : (
          <ul className="handoff__list">
            {watched.map((view) => (
              <li key={view.rotation.id}>
                <span className="tabular handoff__when">
                  {formatDay(view.arrival.checkIn, view.property.timeZone)} ·{' '}
                  {formatHour(view.arrival.checkIn, view.property.timeZone)}
                </span>
                <Link to={`/rotations/${view.rotation.id}`}>{view.property.name}</Link>
                <StatusBadge status={view.readiness.status} />
                <span className="handoff__cause">
                  {view.readiness.causes.map((cause) => cause.label).join(', ')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rotation__panel" aria-labelledby="open-incidents-title">
        <h2 id="open-incidents-title">
          <ShieldAlert size={18} aria-hidden="true" />
          Incidents ouverts
        </h2>
        {openIncidents.length === 0 ? (
          <p className="handoff__empty">Aucun incident ouvert.</p>
        ) : (
          <ul className="handoff__list">
            {openIncidents.map(({ incident, view }) => (
              <li key={incident.id}>
                <Link to={`/rotations/${view.rotation.id}`}>{view.property.name}</Link>
                <strong>{incidentKindLabels[incident.kind]}</strong>
                {incident.blocking && <span className="incident__flag">Bloque l’arrivée</span>}
                <span className="handoff__cause">
                  {incident.note} Suivi par {nameOf(incident.ownerId)}.
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rotation__panel" aria-labelledby="decisions-title">
        <h2 id="decisions-title">
          <Gavel size={18} aria-hidden="true" />
          Décisions récentes
        </h2>
        {decisions.length === 0 ? (
          <p className="handoff__empty">Aucune décision enregistrée.</p>
        ) : (
          <ul className="handoff__list">
            {decisions.map((event) => (
              <li key={event.id}>
                <span className="tabular handoff__when">
                  {formatDay(event.at, 'Europe/Paris')} à {formatHour(event.at, 'Europe/Paris')}
                </span>
                <strong>{propertyOfRotation(event.rotationId)?.name}</strong>
                <span>{event.summary}</span>
                {(event.before || event.after) && (
                  <span className="handoff__cause">
                    {[event.before, event.after].filter(Boolean).join(' → ')}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rotation__panel" aria-labelledby="notes-title">
        <h2 id="notes-title">
          <NotebookPen size={18} aria-hidden="true" />
          Notes de passation
        </h2>
        {state.handoffNotes.length > 0 && (
          <ul className="handoff__list handoff__notes">
            {[...state.handoffNotes].reverse().map((note) => (
              <li key={note.id}>
                <p>{note.text}</p>
                <span className="handoff__cause">
                  {nameOf(note.authorId)}, {formatDay(note.at, 'Europe/Paris')} à{' '}
                  {formatHour(note.at, 'Europe/Paris')}
                </span>
              </li>
            ))}
          </ul>
        )}
        <form className="form handoff__form" onSubmit={handleSubmit}>
          <label className="field">
            Ajouter une note
            <textarea
              name="handoff-note"
              autoComplete="off"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ce que la personne qui reprend doit savoir, ce qui a été promis au voyageur…"
            />
          </label>
          <div className="form__actions">
            <button type="submit" className="button button--primary" disabled={!draft.trim()}>
              Ajouter la note
            </button>
          </div>
        </form>
      </section>
    </section>
  )
}
