import { missionStatusLabels } from '../../domain/labels'
import { missionDue } from '../../domain/schedule'
import type { Person } from '../../domain/types'
import { formatHour } from '../../lib/time'
import type { RotationView } from '../../store/selectors'

interface StepListProps {
  view: RotationView
  people: Person[]
}

export function StepList({ view, people }: StepListProps) {
  const { property, arrival, missions } = view
  const timeZone = property.timeZone
  const nameOf = (personId: string) =>
    people.find((person) => person.id === personId)?.name ?? 'Personne inconnue'

  return (
    <section className="rotation__panel" aria-labelledby="steps-title">
      <h2 id="steps-title">Étapes de préparation</h2>
      <ul className="steps">
        {missions.map((mission) => (
          <li key={mission.id} className={`step step--${mission.status}`}>
            <div className="step__main">
              <p className="step__label">
                {mission.label}
                {!mission.required && <span className="step__optional">Facultative</span>}
              </p>
              <p className={mission.assigneeId ? 'step__owner' : 'step__owner step__owner--none'}>
                {mission.assigneeId ? nameOf(mission.assigneeId) : 'Sans responsable'}
              </p>
            </div>
            <dl className="step__times tabular">
              <div>
                <dt>Créneau</dt>
                <dd>
                  {mission.start && mission.end
                    ? `${formatHour(mission.start, timeZone)} – ${formatHour(mission.end, timeZone)}`
                    : 'À définir'}
                </dd>
              </div>
              <div>
                <dt>Échéance</dt>
                <dd>{formatHour(missionDue(mission, arrival.checkIn), timeZone)}</dd>
              </div>
            </dl>
            <span className={`step__status step__status--${mission.status}`}>
              {missionStatusLabels[mission.status]}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
