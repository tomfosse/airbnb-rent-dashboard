import { CircleCheck, CircleDashed, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { SimulationVerdict as Verdict } from '../../domain/simulation'
import type { Incident, Person } from '../../domain/types'
import { formatDuration, formatHour, minutesBetween } from '../../lib/time'

interface SimulationVerdictProps {
  verdict: Verdict
  deadline: string
  rotationId: string
  blockingIncidents: Incident[]
  people: Person[]
  timeZone: string
}

const tones = { done: 'ok', fits: 'ok', move: 'over', unknown: 'unknown' } as const

const titles = {
  done: 'Vous pouvez accepter',
  fits: 'Vous pouvez accepter',
  move: 'À réorganiser avant d’accepter',
  unknown: 'Impossible de trancher pour l’instant',
}

export function SimulationVerdict({
  verdict,
  deadline,
  rotationId,
  blockingIncidents,
  people,
  timeZone,
}: SimulationVerdictProps) {
  const tone = tones[verdict.kind]
  const Icon = tone === 'ok' ? CircleCheck : tone === 'over' ? TriangleAlert : CircleDashed
  const nameOf = (personId: string | null) =>
    people.find((person) => person.id === personId)?.name ?? 'sans responsable'
  const assignPath = (missionId: string) => `/rotations/${rotationId}?attribuer=${missionId}`

  return (
    <section
      className={`verdict verdict--${tone}`}
      aria-labelledby="verdict-title"
      aria-live="polite"
    >
      <h2 id="verdict-title">
        <Icon size={20} aria-hidden="true" />
        {titles[verdict.kind]}
      </h2>

      {verdict.kind === 'done' && <p>La préparation est déjà terminée.</p>}
      {verdict.kind === 'fits' && (
        <p>
          La préparation finit à {formatHour(verdict.end, timeZone)},{' '}
          {formatDuration(verdict.minutes)} avant la nouvelle heure limite de{' '}
          {formatHour(deadline, timeZone)}.
        </p>
      )}
      {verdict.kind === 'move' && (
        <>
          <p>
            {verdict.steps.length === 1
              ? 'Cette étape finirait après la nouvelle heure limite de'
              : 'Ces étapes finiraient après la nouvelle heure limite de'}{' '}
            {formatHour(deadline, timeZone)} :
          </p>
          <ul className="verdict__steps">
            {verdict.steps.map((step) => (
              <li key={step.mission.id}>
                <span>
                  <strong>{step.mission.label}</strong>, {nameOf(step.mission.assigneeId)} : fin à{' '}
                  {formatHour(step.end, timeZone)},{' '}
                  {formatDuration(minutesBetween(deadline, step.end))} de trop
                </span>
                <Link className="button" to={assignPath(step.mission.id)}>
                  Déplacer
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {verdict.kind === 'unknown' && (
        <ul className="verdict__steps">
          {verdict.missing.map((mission) => (
            <li key={mission.id}>
              <span>
                <strong>{mission.label}</strong> n’a pas encore de créneau.
              </span>
              <Link className="button" to={assignPath(mission.id)}>
                Planifier
              </Link>
            </li>
          ))}
        </ul>
      )}

      {blockingIncidents.length > 0 && (
        <p className="verdict__incident">
          Un incident bloquant reste ouvert : l’arrivée restera à risque tant qu’il n’est pas
          clôturé.
        </p>
      )}
    </section>
  )
}
