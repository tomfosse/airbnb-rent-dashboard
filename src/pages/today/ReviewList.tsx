import { CircleSlash } from 'lucide-react'
import type { Mission, Person, Property } from '../../domain/types'
import { formatDay, formatHour } from '../../lib/time'
import { useRelais } from '../../store/useRelais'

interface ReviewListProps {
  reviews: { mission: Mission; property: Property }[]
  people: Person[]
}

export function ReviewList({ reviews, people }: ReviewListProps) {
  const { dispatch, currentPerson } = useRelais()
  if (reviews.length === 0) return null

  const nameOf = (personId: string | null) =>
    people.find((person) => person.id === personId)?.name ?? 'Sans responsable'

  return (
    <section className="review" aria-labelledby="review-title">
      <h2 id="review-title">
        <CircleSlash size={18} aria-hidden="true" />
        Missions à revoir après annulation
      </h2>
      <ul>
        {reviews.map(({ mission, property }) => (
          <li key={mission.id}>
            <span className="review__mission">
              <strong>
                {property.name}, {mission.label.toLowerCase()}
              </strong>
              <span>
                {nameOf(mission.assigneeId)}
                {mission.start &&
                  `, ${formatDay(mission.start, property.timeZone)} à ${formatHour(mission.start, property.timeZone)}`}
              </span>
            </span>
            <button
              type="button"
              className="button"
              onClick={() =>
                dispatch({
                  type: 'mission/release',
                  missionId: mission.id,
                  actorId: currentPerson.id,
                })
              }
            >
              Libérer l’intervenant
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
