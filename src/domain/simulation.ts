import { preparationDeadline, preparationMargin } from './schedule'
import type { PlannedStep, PreparationMargin } from './schedule'
import type { Mission } from './types'

export interface ArrivalSimulation {
  currentCheckIn: string
  proposedCheckIn: string
  currentDeadline: string
  deadline: string
  before: PreparationMargin
  after: PreparationMargin
  lateSteps: PlannedStep[]
  openSteps: Mission[]
}

export type SimulationVerdict =
  | { kind: 'done' }
  | { kind: 'fits'; end: string; minutes: number }
  | { kind: 'move'; steps: PlannedStep[] }
  | { kind: 'unknown'; missing: Mission[] }

export function simulationVerdict({ after, lateSteps }: ArrivalSimulation): SimulationVerdict {
  if (after.kind === 'complete') return { kind: 'done' }
  if (after.kind === 'unknown') return { kind: 'unknown', missing: after.missing }
  if (lateSteps.length > 0) return { kind: 'move', steps: lateSteps }
  return { kind: 'fits', end: after.end, minutes: after.minutes }
}

export function simulateArrival(
  currentCheckIn: string,
  proposedCheckIn: string,
  missions: Mission[],
): ArrivalSimulation {
  const before = preparationMargin(currentCheckIn, missions)
  const after = preparationMargin(proposedCheckIn, missions)
  const deadline = preparationDeadline(proposedCheckIn)
  const lateSteps =
    after.kind === 'known'
      ? after.steps.filter((step) => Date.parse(step.end) > Date.parse(deadline))
      : []
  const openSteps = missions.filter((mission) => mission.required && mission.status !== 'done')

  return {
    currentCheckIn,
    proposedCheckIn,
    currentDeadline: preparationDeadline(currentCheckIn),
    deadline,
    before,
    after,
    lateSteps,
    openSteps,
  }
}
