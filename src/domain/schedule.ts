import { addMinutes, isBefore, minutesBetween } from '../lib/time'
import type { Mission } from './types'

export const SAFETY_MARGIN_MINUTES = 30

type ScheduledMission = Mission & { start: string; end: string }

export interface PlannedStep {
  mission: Mission
  start: string
  end: string
}

export type PreparationMargin =
  | { kind: 'complete' }
  | { kind: 'unknown'; missing: Mission[] }
  | { kind: 'known'; minutes: number; deadline: string; end: string; steps: PlannedStep[] }

export function preparationDeadline(checkIn: string) {
  return addMinutes(checkIn, -SAFETY_MARGIN_MINUTES)
}

export function missionDue(mission: Mission, checkIn: string) {
  return mission.due ?? preparationDeadline(checkIn)
}

function hasSlot(mission: Mission): mission is ScheduledMission {
  return mission.start !== null && mission.end !== null
}

export function preparationMargin(checkIn: string, missions: Mission[]): PreparationMargin {
  const remaining = missions
    .filter((mission) => mission.required && mission.status !== 'done')
    .sort((a, b) => a.order - b.order)

  if (remaining.length === 0) return { kind: 'complete' }

  const missing = remaining.filter((mission) => !hasSlot(mission))
  if (missing.length > 0) return { kind: 'unknown', missing }

  const steps = remaining
    .filter(hasSlot)
    .map((mission) => ({ mission, start: mission.start, end: mission.end }))
  const end = steps.reduce(
    (latest, step) => (isBefore(latest, step.end) ? step.end : latest),
    steps[0].end,
  )
  const deadline = preparationDeadline(checkIn)

  return { kind: 'known', minutes: minutesBetween(end, deadline), deadline, end, steps }
}
