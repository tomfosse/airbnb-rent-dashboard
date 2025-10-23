import type { ArrivalSimulation } from '../../domain/simulation'
import type { Person } from '../../domain/types'
import { formatDuration, formatHour, minutesBetween } from '../../lib/time'

interface SimulatedStepsProps {
  simulation: ArrivalSimulation
  people: Person[]
  timeZone: string
}

export function SimulatedSteps({ simulation, people, timeZone }: SimulatedStepsProps) {
  const { after, deadline, lateSteps, openSteps } = simulation
  const nameOf = (personId: string | null) =>
    people.find((person) => person.id === personId)?.name ?? 'Sans responsable'
  const lateIds = new Set(lateSteps.map((step) => step.mission.id))

  if (openSteps.length === 0) {
    return (
      <p className="simulation__note">
        Toutes les étapes obligatoires sont terminées : l’horaire demandé ne dépend plus de la
        préparation.
      </p>
    )
  }

  return (
    <section className="rotation__panel" aria-labelledby="simulated-steps-title">
      <h2 id="simulated-steps-title">Étapes encore ouvertes</h2>
      <table className="simulation__table">
        <thead>
          <tr>
            <th scope="col">Étape</th>
            <th scope="col">Responsable</th>
            <th scope="col">Fin prévue</th>
            <th scope="col">Avant {formatHour(deadline, timeZone)} ?</th>
          </tr>
        </thead>
        <tbody>
          {openSteps.map((mission) => {
            const planned =
              after.kind === 'known'
                ? after.steps.find((step) => step.mission.id === mission.id)
                : undefined
            const late = lateIds.has(mission.id)
            return (
              <tr key={mission.id} className={late ? 'simulation__late' : undefined}>
                <th scope="row">{mission.label}</th>
                <td>{nameOf(mission.assigneeId)}</td>
                <td className="tabular">
                  {planned ? formatHour(planned.end, timeZone) : 'Sans créneau'}
                </td>
                <td>
                  {!planned
                    ? 'Impossible à dire'
                    : late
                      ? `Non, ${formatDuration(minutesBetween(deadline, planned.end))} de trop`
                      : 'Oui'}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}
