import { addMinutes } from '../lib/time'
import type { Mission } from './types'

export const SAFETY_MARGIN_MINUTES = 30

export function preparationDeadline(checkIn: string) {
  return addMinutes(checkIn, -SAFETY_MARGIN_MINUTES)
}

export function missionDue(mission: Mission, checkIn: string) {
  return mission.due ?? preparationDeadline(checkIn)
}
