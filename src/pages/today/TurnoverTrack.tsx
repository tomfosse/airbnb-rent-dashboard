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
  const elapsed = offset(now)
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
        {elapsed > 0 && (
          <span className="track__elapsed" style={{ width: `${elapsed}%` }} aria-hidden="true" />
        )}
        {scheduled.map((mission) => {
          const ongoing =
            mission.status === 'accepted' &&
            !isBefore(now, mission.start!) &&
            isBefore(now, mission.end!)
          const progress = ongoing
            ? Math.round(
                ((Date.parse(now) - Date.parse(mission.start!)) /
                  (Date.parse(mission.end!) - Date.parse(mission.start!))) *
                  100,
              )
            : 0
          return (
            <span
              key={mission.id}
              className={`track__step track__step--${ongoing ? 'ongoing' : mission.status}`}
              style={{
                left: `${offset(mission.start!)}%`,
                width: `calc(${offset(mission.end!) - offset(mission.start!)}% - 2px)`,
                ...(ongoing && { '--progress': `${progress}%` }),
              }}
            >
              <span className="visually-hidden">
                {mission.label}, {formatHour(mission.start!, timeZone)} à{' '}
                {formatHour(mission.end!, timeZone)},{' '}
                {ongoing ? 'en cours' : missionStatusLabels[mission.status]}
              </span>
            </span>
          )
        })}
      </div>
      <div className="track__scale">
        <span>
          <span className="track__word">
            {departure && trackStart === departure.checkOut ? 'Départ' : 'Début'}{' '}
          </span>
          {formatHour(trackStart, timeZone)}
        </span>
        <span>
          Prêt avant {formatHour(readiness.deadline, timeZone)}
          <span className="track__word">, arrivée {formatHour(trackEnd, timeZone)}</span>
        </span>
      </div>
    </div>
  )
}
