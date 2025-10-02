import { beforeEach, describe, expect, it } from 'vitest'
import { createDemoState } from '../data/demo'
import type { RelaisState } from '../domain/types'
import { relaisReducer } from './reducer'

let state: RelaisState

beforeEach(() => {
  state = createDemoState()
})

const missionById = (current: RelaisState, id: string) =>
  current.missions.find((mission) => mission.id === id)

describe('relaisReducer', () => {
  it('proposes a mission to someone else and confirms it when self assigned', () => {
    const proposed = relaisReducer(state, {
      type: 'mission/assign',
      missionId: 'm-studio-access',
      assigneeId: 'yanis',
      start: '2025-10-17T13:30:00+02:00',
      end: '2025-10-17T14:00:00+02:00',
      due: null,
      actorId: 'nora',
    })
    expect(missionById(proposed, 'm-studio-access')?.status).toBe('proposed')

    const selfAssigned = relaisReducer(state, {
      type: 'mission/assign',
      missionId: 'm-studio-access',
      assigneeId: 'nora',
      start: '2025-10-17T13:30:00+02:00',
      end: '2025-10-17T14:00:00+02:00',
      due: null,
      actorId: 'nora',
    })
    expect(missionById(selfAssigned, 'm-studio-access')?.status).toBe('accepted')
  })

  it('sends a declined mission back to assignment and keeps the old slot in history', () => {
    const next = relaisReducer(state, {
      type: 'mission/decline',
      missionId: 'm-vallon-cleaning',
      actorId: 'lucie',
    })

    expect(missionById(next, 'm-vallon-cleaning')).toMatchObject({
      status: 'to_assign',
      assigneeId: null,
      start: null,
    })
    expect(next.history.at(-1)).toMatchObject({
      action: 'mission_declined',
      actorId: 'lucie',
      before: 'ven. 17 oct. · 14 h 30 – 16 h 30',
    })
  })

  it('moves the demo clock forward with each recorded event', () => {
    const next = relaisReducer(state, {
      type: 'mission/complete',
      missionId: 'm-studio-cleaning',
      actorId: 'lucie',
    })
    expect(Date.parse(next.clock)).toBeGreaterThan(Date.parse(state.clock))
    expect(next.history).toHaveLength(state.history.length + 1)
  })
})
