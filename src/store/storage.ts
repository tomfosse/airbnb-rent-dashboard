import { createDemoState } from '../data/demo'
import type { RelaisState } from '../domain/types'

const STORAGE_KEY = 'relais:demo'
const SCHEMA_VERSION = 6

interface SavedDemo {
  version: number
  state: RelaisState
}

export function loadDemoState(): RelaisState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createDemoState()
    const saved = JSON.parse(raw) as SavedDemo
    return saved.version === SCHEMA_VERSION ? saved.state : createDemoState()
  } catch {
    return createDemoState()
  }
}

export function saveDemoState(state: RelaisState) {
  const saved: SavedDemo = { version: SCHEMA_VERSION, state }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
  } catch (error) {
    console.warn('Rent manager : impossible d’enregistrer la démo', error)
  }
}
