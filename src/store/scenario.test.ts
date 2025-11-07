import { describe, expect, it } from 'vitest'
import { createDemoState } from '../data/demo'
import type { RelaisState } from '../domain/types'
import { relaisReducer } from './reducer'
import type { RelaisAction } from './reducer'
import { buildRotationView, compareArrivals, upcomingArrivals } from './selectors'

const nora = 'nora'
const yanis = 'yanis'
const lucie = 'lucie'

function play(state: RelaisState, actions: RelaisAction[]) {
  return actions.reduce(relaisReducer, state)
}

function studio(state: RelaisState) {
  const rotation = state.rotations.find((turnover) => turnover.id === 'rot-studio-1017')!
  return buildRotationView(state, rotation)!
}

describe('studio panier demo scenario', () => {
  it('starts at the top of the today view as at risk because of the lock', () => {
    const state = createDemoState()
    const [first] = upcomingArrivals(state, state.people[0]).sort(compareArrivals)

    expect(first.property.name).toBe('Studio Panier')
    expect(first.readiness.status).toBe('at_risk')
    expect(first.readiness.causes[0].label).toBe('Accès bloqué')
  })

  it('stays at risk when a step is finished while the lock incident is open', () => {
    const state = play(createDemoState(), [
      { type: 'mission/complete', missionId: 'm-studio-cleaning', actorId: lucie },
    ])

    expect(studio(state).missions[0].status).toBe('done')
    expect(studio(state).readiness.status).toBe('at_risk')
  })

  it('becomes ready once the co-host checked the lock and every step is confirmed', () => {
    const state = play(createDemoState(), [
      {
        type: 'mission/assign',
        missionId: 'm-studio-access',
        assigneeId: yanis,
        start: '2025-10-17T13:20:00+02:00',
        end: '2025-10-17T13:40:00+02:00',
        due: null,
        actorId: nora,
      },
      { type: 'mission/accept', missionId: 'm-studio-access', actorId: yanis },
      { type: 'incident/close', incidentId: 'inc-1', actorId: yanis },
      { type: 'mission/complete', missionId: 'm-studio-access', actorId: yanis },
      { type: 'mission/complete', missionId: 'm-studio-cleaning', actorId: lucie },
      { type: 'mission/complete', missionId: 'm-studio-inspection', actorId: yanis },
    ])

    expect(studio(state).readiness.status).toBe('ready')
    const authors = state.history
      .filter((event) => event.rotationId === 'rot-studio-1017' && event.action === 'mission_done')
      .map((event) => event.actorId)
    expect(authors).toEqual([yanis, lucie, yanis])
  })
})
