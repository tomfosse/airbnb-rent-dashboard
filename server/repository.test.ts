import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { relaisReducer } from '../src/store/reducer'
import { workspace } from '../src/test/fixtures'
import type { Database } from './db'
import { importState, loadState, saveChanges } from './repository'
import { memoryDatabase } from './testing'

let db: Database

beforeEach(async () => {
  db = await memoryDatabase()
})

afterEach(async () => {
  await db.close()
})

describe('repository', () => {
  it('gives back the imported workspace unchanged', async () => {
    const state = workspace()
    await importState(db, state)
    expect(await loadState(db, state.clock)).toEqual(state)
  })

  it('stores only what an action changed', async () => {
    const before = workspace()
    await importState(db, before)
    const after = relaisReducer(before, {
      type: 'incident/close',
      incidentId: 'inc-1',
      actorId: 'hugo',
    })
    await saveChanges(db, before, after)

    const reloaded = await loadState(db, after.clock)
    expect(reloaded.incidents[0]).toMatchObject({ closedBy: 'hugo' })
    expect(reloaded.history.map((event) => event.id)).toEqual(['evt-1', 'evt-2'])
  })

  it('keeps the time a step was finished', async () => {
    const before = workspace()
    await importState(db, before)
    const after = relaisReducer(before, {
      type: 'mission/complete',
      missionId: 'm-1',
      actorId: 'ines',
    })
    await saveChanges(db, before, after)

    const reloaded = await loadState(db, after.clock)
    expect(reloaded.missions.find((mission) => mission.id === 'm-1')).toMatchObject({
      status: 'done',
      doneAt: '2025-03-14T08:01:00.000Z',
    })
  })

  it('moves pending Airbnb bookings into the calendar on sync', async () => {
    const before = workspace()
    await importState(db, before)
    const after = relaisReducer(before, { type: 'airbnb/sync' })
    await saveChanges(db, before, after)

    const reloaded = await loadState(db, after.clock)
    expect(reloaded.bookings.map((booking) => booking.id)).toContain('B-4')
    expect(reloaded.airbnb.pending).toEqual({ events: [], bookings: [] })
    expect(reloaded.airbnb.lastSyncAt).toBe(after.clock)
  })
})
