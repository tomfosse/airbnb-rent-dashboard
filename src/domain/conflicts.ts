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
  return Date.parse(a.start) < Date.parse(b.end) && Date.parse(b.start) < Date.parse(a.end)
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

export interface ProviderOverlap {
  assigneeId: string
  first: Mission
  second: Mission
}

export function findProviderOverlaps(missions: Mission[]) {
  const scheduled = missions
    .filter((mission) => mission.assigneeId && mission.start && mission.end)
    .filter((mission) => mission.status !== 'done')
    .sort((a, b) => Date.parse(a.start!) - Date.parse(b.start!))

  const overlaps: ProviderOverlap[] = []
  scheduled.forEach((first, index) => {
    for (const second of scheduled.slice(index + 1)) {
      if (Date.parse(second.start!) >= Date.parse(first.end!)) break
      if (second.assigneeId === first.assigneeId) {
        overlaps.push({ assigneeId: first.assigneeId!, first, second })
      }
    }
  })
  return overlaps
}
