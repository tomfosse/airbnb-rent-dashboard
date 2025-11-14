import { formatHour } from '../../lib/time'
import type { RotationView } from '../../store/selectors'

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

const earliest = (dates: string[]) =>
  dates.reduce((first, date) => (Date.parse(date) < Date.parse(first) ? date : first))

interface RotationTimelineProps {
  view: RotationView
  now: string
}

export function RotationTimeline({ view, now }: RotationTimelineProps) {
  const { property, arrival, departure, missions, readiness } = view
  const timeZone = property.timeZone
  const windowStart = earliest([
    departure?.checkOut ?? now,
    ...missions.flatMap((mission) => (mission.start ? [mission.start] : [])),
  ])
  const windowEnd = arrival.checkIn
  const span = Math.max(Date.parse(windowEnd) - Date.parse(windowStart), 1)
  const position = (iso: string) =>
    clamp(((Date.parse(iso) - Date.parse(windowStart)) / span) * 100, 0, 100)

  return (
    <section className="rotation__panel timeline" aria-labelledby="timeline-title">
      <h2 id="timeline-title">Chronologie</h2>
      <div className="timeline__scale tabular">
        <span>{formatHour(windowStart, timeZone)}</span>
        <span>Arrivée {formatHour(windowEnd, timeZone)}</span>
      </div>
      <ol className="timeline__rows">
        {missions.map((mission) => (
          <li key={mission.id} className="timeline__row">
            <span className="timeline__label">{mission.label}</span>
            <span className="timeline__track">
              {mission.start && mission.end && (
                <span
                  className={`timeline__bar timeline__bar--${mission.status}`}
                  style={{
                    left: `${position(mission.start)}%`,
                    width: `${position(mission.end) - position(mission.start)}%`,
                  }}
                >
                  <span className="visually-hidden">
                    {formatHour(mission.start, timeZone)} – {formatHour(mission.end, timeZone)}
                  </span>
                </span>
              )}
              <span
                className="timeline__buffer"
                style={{ left: `${position(readiness.deadline)}%`, right: 0 }}
                aria-hidden="true"
              />
            </span>
          </li>
        ))}
      </ol>
      <p className="timeline__legend">
        <span className="timeline__legend-buffer" aria-hidden="true" />
        Marge de sécurité, tout doit être prêt avant {formatHour(readiness.deadline, timeZone)}
      </p>
    </section>
  )
}
