import type { Mission } from './types'

interface Slot {
  start: string
  end: string
}

export interface Candidate extends Slot {
  missionId: string
  assigneeId: string
}

export function slotsOverlap(a: Slot, b: Slot) {
  return Date.parse(a.start) <= Date.parse(b.end) && Date.parse(b.start) <= Date.parse(a.end)
}

export function findConflicts(missions: Mission[], candidate: Candidate) {
  return missions.filter(
    (mission) =>
      mission.id !== candidate.missionId &&
      mission.assigneeId === candidate.assigneeId &&
      mission.status !== 'done' &&
      mission.start !== null &&
      mission.end !== null &&
      slotsOverlap({ start: mission.start, end: mission.end }, candidate),
  )
}
