import { addMinutes, minutesBetween } from '../lib/time'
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

function chainSteps(missions: ScheduledMission[]): PlannedStep[] {
  let previousEnd = Number.NEGATIVE_INFINITY
  return missions.map((mission) => {
    const slotStart = Date.parse(mission.start)
    const duration = Date.parse(mission.end) - slotStart
    const start = Math.max(slotStart, previousEnd)
    previousEnd = start + duration
    return {
      mission,
      start: new Date(start).toISOString(),
      end: new Date(previousEnd).toISOString(),
    }
  })
}

export function preparationMargin(checkIn: string, missions: Mission[]): PreparationMargin {
  const remaining = missions
    .filter((mission) => mission.required && mission.status !== 'done')
    .sort((a, b) => a.order - b.order)

  if (remaining.length === 0) return { kind: 'complete' }

  const missing = remaining.filter((mission) => !hasSlot(mission))
  if (missing.length > 0) return { kind: 'unknown', missing }

  const steps = chainSteps(remaining.filter(hasSlot))
  const end = steps[steps.length - 1].end
  const deadline = preparationDeadline(checkIn)

  return { kind: 'known', minutes: minutesBetween(end, deadline), deadline, end, steps }
}
