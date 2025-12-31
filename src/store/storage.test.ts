import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { workspace } from '../test/fixtures'
import { loadDemoState, saveDemoState } from './storage'

function memoryStorage() {
  const items = new Map<string, string>()
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  }
}

describe('demo storage', () => {
  beforeEach(() => {
    vi.stubGlobal('window', { localStorage: memoryStorage() })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('restores the visitor changes while the server data stays the same', () => {
    const snapshot = workspace()
    const edited = { ...snapshot, missions: snapshot.missions.slice(1) }
    saveDemoState(snapshot, edited)

    expect(loadDemoState(workspace())).toEqual(edited)
  })

  it('drops the saved copy when the server data changes with the same counts', () => {
    const snapshot = workspace()
    saveDemoState(snapshot, { ...snapshot, missions: snapshot.missions.slice(1) })
    const reassigned = {
      ...snapshot,
      missions: snapshot.missions.map((mission, index) =>
        index === 0 ? { ...mission, assigneeId: null } : mission,
      ),
    }

    expect(loadDemoState(reassigned)).toEqual(reassigned)
  })
})
