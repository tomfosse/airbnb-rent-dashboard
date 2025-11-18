import { missionStatusLabels } from '../../domain/labels'
import { formatHour, isBefore } from '../../lib/time'
import type { RotationView } from '../../store/selectors'

const clampPercent = (value: number) => Math.min(Math.max(value, 0), 100)

const earliest = (dates: string[]) =>
  dates.reduce((first, date) => (Date.parse(date) < Date.parse(first) ? date : first))

interface TurnoverTrackProps {
  view: RotationView
  now: string
}

export function TurnoverTrack({ view, now }: TurnoverTrackProps) {
  const { property, arrival, departure, missions, readiness } = view
  const timeZone = property.timeZone
  const trackStart = earliest([
    departure?.checkOut ?? now,
    ...missions.flatMap((mission) => (mission.start ? [mission.start] : [])),
  ])
  const trackEnd = arrival.checkIn
  const span = Math.max(Date.parse(trackEnd) - Date.parse(trackStart), 1)
  const offset = (iso: string) =>
    clampPercent(((Date.parse(iso) - Date.parse(trackStart)) / span) * 100)
  const nowIsOnTrack = !isBefore(now, trackStart) && isBefore(now, trackEnd)
  const deadlineOffset = offset(readiness.deadline)
  const scheduled = missions.filter((mission) => mission.start && mission.end)

  return (
    <div className="track">
      <div className="track__rail">
        <span
          className="track__buffer"
          style={{ left: `${deadlineOffset}%`, right: 0 }}
          title={`Marge de sécurité avant l’arrivée, prêt avant ${formatHour(readiness.deadline, timeZone)}`}
        />
        {scheduled.map((mission) => (
          <span
            key={mission.id}
            className={`track__step track__step--${mission.status}`}
            style={{
              left: `${offset(mission.start!)}%`,
              width: `${offset(mission.end!) - offset(mission.start!)}%`,
            }}
          >
            <span className="visually-hidden">
              {mission.label}, {formatHour(mission.start!, timeZone)} à{' '}
              {formatHour(mission.end!, timeZone)}, {missionStatusLabels[mission.status]}
            </span>
          </span>
        ))}
        {nowIsOnTrack && (
          <span className="track__now" style={{ left: `${offset(now)}%` }} aria-hidden="true" />
        )}
      </div>
      <div className="track__scale">
        <span>
          <span className="track__word">
            {departure && trackStart === departure.checkOut ? 'Départ' : 'Début'}{' '}
          </span>
          {formatHour(trackStart, timeZone)}
        </span>
        <span>Prêt avant {formatHour(readiness.deadline, timeZone)}</span>
        <span>
          <span className="track__word">Arrivée </span>
          {formatHour(trackEnd, timeZone)}
        </span>
      </div>
    </div>
  )
}
