import { Link } from 'react-router-dom'
import { StatusBadge } from '../../components/StatusBadge'
import type { Person } from '../../domain/types'
import { dateInputValue, formatHour, formatLongDay, isBefore } from '../../lib/time'
import type { RotationView } from '../../store/selectors'

interface PlanningListProps {
  views: RotationView[]
  people: Person[]
  from: string
  until: string
}

export function PlanningList({ views, people, from, until }: PlanningListProps) {
  const nameOf = (personId: string | null) =>
    people.find((person) => person.id === personId)?.name ?? 'Sans responsable'
  const upcoming = views
    .filter(
      ({ arrival }) =>
        arrival.status === 'confirmed' &&
        !isBefore(arrival.checkIn, from) &&
        isBefore(arrival.checkIn, until),
    )
    .sort((a, b) => Date.parse(a.arrival.checkIn) - Date.parse(b.arrival.checkIn))

  const days = new Map<string, RotationView[]>()
  for (const view of upcoming) {
    const day = dateInputValue(view.arrival.checkIn, view.property.timeZone)
    days.set(day, [...(days.get(day) ?? []), view])
  }

  if (upcoming.length === 0) {
    return <p className="planning-list__empty">Aucune arrivée sur les sept prochains jours.</p>
  }

  return (
    <div className="planning-list">
      {[...days.values()].map((dayViews) => {
        const first = dayViews[0]
        return (
          <section key={first.arrival.checkIn} className="planning-list__day">
            <h2>{formatLongDay(first.arrival.checkIn, first.property.timeZone)}</h2>
            <ul>
              {dayViews.map(({ rotation, property, arrival, missions, readiness }) => {
                const timeZone = property.timeZone
                const open = missions.filter((mission) => mission.status !== 'done')
                return (
                  <li key={rotation.id}>
                    <Link to={`/rotations/${rotation.id}`} className="planning-list__item">
                      <span className="planning-list__heading">
                        <strong>{property.name}</strong>
                        <StatusBadge status={readiness.status} />
                      </span>
                      <span className="planning-list__times tabular">
                        Arrivée à {formatHour(arrival.checkIn, timeZone)}, prêt avant{' '}
                        <strong>{formatHour(readiness.deadline, timeZone)}</strong>
                      </span>
                      {open.length === 0 ? (
                        <span className="planning-list__mission">Préparation terminée</span>
                      ) : (
                        open.map((mission) => (
                          <span key={mission.id} className="planning-list__mission">
                            {mission.label}, {nameOf(mission.assigneeId)},{' '}
                            <span className="planning-list__slot">
                              {mission.start && mission.end
                                ? `${formatHour(mission.start, timeZone)} – ${formatHour(mission.end, timeZone)}`
                                : 'sans créneau'}
                            </span>
                          </span>
                        ))
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
