import { Clock, MapPin } from 'lucide-react'
import { missionStatusLabels } from '../../domain/labels'
import { formatDay, formatHour } from '../../lib/time'
import type { AssignedMission } from '../../store/selectors'

export function MissionCard({ item }: { item: AssignedMission }) {
  const { mission, property, arrival } = item
  const timeZone = property.timeZone

  return (
    <article className={`mission-card mission-card--${mission.status}`}>
      <header className="mission-card__header">
        <h2>{mission.label}</h2>
        <span className={`step__status step__status--${mission.status}`}>
          {missionStatusLabels[mission.status]}
        </span>
      </header>
      <p className="mission-card__line">
        <Clock size={16} aria-hidden="true" />
        <span className="tabular">
          {mission.start && mission.end
            ? `${formatDay(mission.start, timeZone)} · ${formatHour(mission.start, timeZone)} – ${formatHour(mission.end, timeZone)}`
            : 'Créneau à confirmer'}
        </span>
      </p>
      <p className="mission-card__line">
        <MapPin size={16} aria-hidden="true" />
        <span>
          <strong>{property.name}</strong>
          <br />
          {property.address}
        </span>
      </p>
      <p className="mission-card__arrival">
        Prochaine arrivée à {formatHour(arrival.checkIn, timeZone)}
      </p>
      {mission.instructions && <p className="mission-card__instructions">{mission.instructions}</p>}
    </article>
  )
}
