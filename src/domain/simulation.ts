import { preparationDeadline, preparationMargin } from './schedule'
import type { PlannedStep, PreparationMargin } from './schedule'
import type { Mission } from './types'

export interface ArrivalSimulation {
  currentCheckIn: string
  proposedCheckIn: string
  deadline: string
  before: PreparationMargin
  after: PreparationMargin
  lateSteps: PlannedStep[]
  openSteps: Mission[]
}

export function simulateArrival(
  currentCheckIn: string,
  proposedCheckIn: string,
  missions: Mission[],
): ArrivalSimulation {
  const before = preparationMargin(currentCheckIn, missions)
  const after = preparationMargin(proposedCheckIn, missions)
  const deadline = proposedCheckIn
  const lateSteps =
    after.kind === 'known'
      ? after.steps.filter((step) => Date.parse(step.end) > Date.parse(deadline))
      : []
  const openSteps = missions.filter((mission) => mission.required && mission.status !== 'done')

  return {
    currentCheckIn,
    proposedCheckIn,
    deadline: preparationDeadline(proposedCheckIn),
    before,
    after,
    lateSteps,
    openSteps,
  }
}
