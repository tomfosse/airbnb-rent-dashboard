import { formatHour } from '../../lib/time'
import type { RotationView } from '../../store/selectors'

interface RotationTimelineProps {
  view: RotationView
  now: string
}

export function RotationTimeline({ view, now }: RotationTimelineProps) {
  const { property, arrival, departure, missions, readiness } = view
  const timeZone = property.timeZone
  const windowStart = departure?.checkOut ?? now
  const windowEnd = arrival.checkIn
  const span = Date.parse(windowEnd) - Date.parse(windowStart)
  const position = (iso: string) => ((Date.parse(iso) - Date.parse(windowStart)) / span) * 100

  return (
    <section className="rotation__panel timeline" aria-labelledby="timeline-title">
      <h2 id="timeline-title">Chronologie</h2>
      <div className="timeline__scale tabular">
        <span>{departure ? `Départ ${formatHour(windowStart, timeZone)}` : 'Maintenant'}</span>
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
                className="timeline__deadline"
                style={{ left: `${position(readiness.deadline)}%` }}
                aria-hidden="true"
              />
            </span>
          </li>
        ))}
      </ol>
      <p className="timeline__legend">
        <span className="timeline__legend-deadline" aria-hidden="true" />
        Heure limite de préparation : {formatHour(readiness.deadline, timeZone)}
      </p>
    </section>
  )
}
