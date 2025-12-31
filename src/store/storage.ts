import type { RelaisState } from '../domain/types'

const STORAGE_KEY = 'relais:demo'
const SCHEMA_VERSION = 11

interface SavedDemo {
  version: number
  baseline: string
  state: RelaisState
}

function baselineOf(snapshot: RelaisState) {
  const text = JSON.stringify(snapshot)
  let hash = 0x811c9dc5
  for (let index = 0; index < text.length; index++) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193)
  }
  return `${snapshot.clock}|${(hash >>> 0).toString(36)}`
}

export function loadDemoState(snapshot: RelaisState): RelaisState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return snapshot
    const saved = JSON.parse(raw) as SavedDemo
    const current = saved.version === SCHEMA_VERSION && saved.baseline === baselineOf(snapshot)
    return current ? saved.state : snapshot
  } catch {
    return snapshot
  }
}

export function saveDemoState(snapshot: RelaisState, state: RelaisState) {
  const saved: SavedDemo = { version: SCHEMA_VERSION, baseline: baselineOf(snapshot), state }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
  } catch (error) {
    console.warn('Rent manager : impossible d’enregistrer la démo', error)
  }
}
