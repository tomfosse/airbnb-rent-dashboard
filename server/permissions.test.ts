import { describe, expect, it } from 'vitest'
import { workspace } from '../src/test/fixtures'
import { canPerform, withActor } from './permissions'
import type { ClientAction } from './permissions'

const state = workspace()
const person = (id: string) => state.people.find((member) => member.id === id)!

const closeIncident: ClientAction = { type: 'incident/close', incidentId: 'inc-1', actorId: '' }
const cancelHalles: ClientAction = { type: 'booking/cancel', bookingId: 'B-3', actorId: '' }

describe('canPerform', () => {
  it('lets the host act on every listing they manage', () => {
    expect(canPerform(state, person('claire'), closeIncident)).toBe(true)
    expect(canPerform(state, person('claire'), cancelHalles)).toBe(true)
  })

  it('keeps a co-host to the listings given to them', () => {
    expect(canPerform(state, person('hugo'), closeIncident)).toBe(true)
    expect(canPerform(state, person('hugo'), cancelHalles)).toBe(false)
  })

  it('lets a cleaner answer only their own missions', () => {
    const accept = (missionId: string): ClientAction => ({
      type: 'mission/complete',
      missionId,
      actorId: '',
    })
    expect(canPerform(state, person('ines'), accept('m-1'))).toBe(true)
    expect(canPerform(state, person('paul'), accept('m-1'))).toBe(false)
  })

  it('keeps manager actions away from cleaners', () => {
    expect(canPerform(state, person('ines'), closeIncident)).toBe(false)
    expect(canPerform(state, person('ines'), { type: 'airbnb/sync' })).toBe(false)
  })

  it('lets a cleaner report an incident only where they have a mission', () => {
    const report = (rotationId: string): ClientAction => ({
      type: 'incident/report',
      incident: {
        rotationId,
        kind: 'other',
        note: 'Ampoule grillée',
        blocking: false,
        ownerId: 'claire',
      },
      actorId: '',
    })
    expect(canPerform(state, person('ines'), report('rot-canal'))).toBe(true)
    expect(canPerform(state, person('ines'), report('rot-halles'))).toBe(false)
  })

  it('refuses an action on something that does not exist', () => {
    expect(
      canPerform(state, person('claire'), {
        type: 'booking/cancel',
        bookingId: 'B-404',
        actorId: '',
      }),
    ).toBe(false)
  })
})

describe('withActor', () => {
  it('replaces the author sent by the client', () => {
    expect(withActor({ ...closeIncident, actorId: 'claire' }, 'ines')).toMatchObject({
      actorId: 'ines',
    })
  })

  it('leaves actions without an author untouched', () => {
    expect(withActor({ type: 'airbnb/sync' }, 'ines')).toEqual({ type: 'airbnb/sync' })
  })
})
