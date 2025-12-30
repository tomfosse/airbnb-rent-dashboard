import { Link } from 'react-router-dom'
import { marginLabel } from '../../components/marginLabel'
import { StatusBadge } from '../../components/StatusBadge'
import type { CauseCode } from '../../domain/readiness'
import { formatDay, formatHour } from '../../lib/time'
import type { RotationView } from '../../store/selectors'
import { TurnoverTrack } from './TurnoverTrack'

const actionLabels: Record<CauseCode, string> = {
  blocking_incident: 'Traiter l’incident',
  overdue: 'Revoir le planning',
  late_finish: 'Revoir le planning',
  unassigned: 'Attribuer',
  no_slot: 'Choisir un créneau',
  awaiting_confirmation: 'Voir la mission',
}

interface ArrivalCardProps {
  view: RotationView
  now: string
}

export function ArrivalCard({ view, now }: ArrivalCardProps) {
  const { rotation, property, arrival, readiness } = view
  const headline = readiness.causes[0]
  const otherCauses = readiness.causes.length - 1
  const timeZone = property.timeZone

  return (
    <article className={`arrival-card arrival-card--${readiness.status}`}>
      <div className="arrival-card__time">
        <span className="arrival-card__hour">{formatHour(arrival.checkIn, timeZone)}</span>
        <span className="arrival-card__day">{formatDay(arrival.checkIn, timeZone)}</span>
      </div>
      <div className="arrival-card__body">
        <div className="arrival-card__heading">
          <h3>{property.name}</h3>
          <StatusBadge status={readiness.status} />
        </div>
        {headline && <p className="arrival-card__cause">{headline.label}</p>}
        <ul className="arrival-card__meta">
          <li className="arrival-card__deadline">
            Prêt avant{' '}
            <strong className="tabular">{formatHour(readiness.deadline, timeZone)}</strong>
          </li>
          <li>{arrival.guests} voyageurs</li>
          <li>{marginLabel(readiness.margin)}</li>
          {otherCauses > 0 && (
            <li>
              {otherCauses === 1
                ? 'Un autre point à traiter'
                : `${otherCauses} autres points à traiter`}
            </li>
          )}
        </ul>
      </div>
      <Link className="arrival-card__action" to={`/rotations/${rotation.id}`}>
        {headline ? actionLabels[headline.code] : 'Voir la rotation'}
      </Link>
      <TurnoverTrack view={view} now={now} />
    </article>
  )
}
