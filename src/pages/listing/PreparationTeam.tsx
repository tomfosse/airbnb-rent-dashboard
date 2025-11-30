import { Phone } from 'lucide-react'
import { roleLabels } from '../../domain/labels'
import type { Property } from '../../domain/types'
import { formatDuration } from '../../lib/time'
import { canManageProperty } from '../../store/selectors'
import { useRelais } from '../../store/useRelais'

export function PreparationTeam({ property }: { property: Property }) {
  const { state } = useRelais()
  const rotationIds = new Set(
    state.rotations
      .filter((rotation) => rotation.propertyId === property.id && !rotation.outcome)
      .map((rotation) => rotation.id),
  )
  const openMissions = state.missions.filter(
    (mission) => rotationIds.has(mission.rotationId) && mission.status !== 'done',
  )
  const team = state.people
    .map((person) => ({
      person,
      missions: openMissions.filter((mission) => mission.assigneeId === person.id).length,
    }))
    .filter(
      ({ person, missions }) =>
        (person.role !== 'cleaner' && canManageProperty(person, property.id)) || missions > 0,
    )
  const requiredMinutes = property.steps
    .filter((step) => step.required)
    .reduce((sum, step) => sum + step.durationMinutes, 0)

  return (
    <section className="listing-panel" aria-labelledby="preparation-title">
      <h2 id="preparation-title">Préparation type</h2>
      <ol className="preparation-steps">
        {property.steps.map((step) => (
          <li key={step.kind}>
            <span>
              {step.label}
              {!step.required && <small>facultatif</small>}
            </span>
            <span className="tabular">{formatDuration(step.durationMinutes)}</span>
          </li>
        ))}
      </ol>
      <p className="preparation-steps__total">
        {formatDuration(requiredMinutes)} entre un départ et une arrivée
      </p>

      <h3 className="listing-panel__subtitle">Équipe</h3>
      <ul className="team">
        {team.map(({ person, missions }) => (
          <li key={person.id}>
            <div>
              <p className="team__name">{person.name}</p>
              <p className="team__role">
                {roleLabels[person.role]}
                {missions > 0 &&
                  `, ${missions} ${missions === 1 ? 'intervention prévue' : 'interventions prévues'}`}
              </p>
            </div>
            <a
              className="team__phone"
              href={`tel:${person.phone.replaceAll(' ', '')}`}
              aria-label={`Appeler ${person.name}`}
            >
              <Phone size={14} aria-hidden="true" />
              {person.phone}
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
