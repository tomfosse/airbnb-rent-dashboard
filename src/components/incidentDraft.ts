import type { IncidentKind } from '../domain/types'

export interface IncidentDraft {
  id: string
  kind: IncidentKind | ''
  note: string
  ownerId: string
  blocking: boolean
}

const keyOf = (rotationId: string) => `relais:incident-draft:${rotationId}`

export function newIncidentId() {
  return `inc-${crypto.randomUUID()}`
}

export function loadIncidentDraft(rotationId: string): IncidentDraft | null {
  try {
    const raw = window.localStorage.getItem(keyOf(rotationId))
    return raw ? (JSON.parse(raw) as IncidentDraft) : null
  } catch {
    return null
  }
}

export function saveIncidentDraft(rotationId: string, draft: IncidentDraft) {
  try {
    window.localStorage.setItem(keyOf(rotationId), JSON.stringify(draft))
  } catch {
    return
  }
}

export function clearIncidentDraft(rotationId: string) {
  try {
    window.localStorage.removeItem(keyOf(rotationId))
  } catch {
    return
  }
}
