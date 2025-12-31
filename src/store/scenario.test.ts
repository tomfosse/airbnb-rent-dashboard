import { describe, expect, it } from 'vitest'
import type { RelaisState } from '../domain/types'
import { workspace } from '../test/fixtures'
import { relaisReducer } from './reducer'
import type { RelaisAction } from './reducer'
import { statusReason } from '../domain/statusReason'
import { buildRotationView, urgentAlerts } from './selectors'

function play(state: RelaisState, actions: RelaisAction[]) {
  return actions.reduce(relaisReducer, state)
}

function canal(state: RelaisState) {
  const rotation = state.rotations.find((turnover) => turnover.id === 'rot-canal')!
  return buildRotationView(state, rotation)!
}

describe('canal arrival with a broken key box', () => {
  it('starts at risk because the access is blocked', () => {
    const view = canal(workspace())

    expect(view.readiness.status).toBe('at_risk')
    expect(view.readiness.causes[0].label).toBe('Accès bloqué')
  })

  it('stays at risk when a step is finished while the incident is open', () => {
    const state = play(workspace(), [
      { type: 'mission/complete', missionId: 'm-1', actorId: 'ines' },
    ])

    expect(canal(state).missions[0].status).toBe('done')
    expect(canal(state).readiness.status).toBe('at_risk')
  })

  it('becomes ready once the key box is fixed and every step is done', () => {
    const state = play(workspace(), [
      {
        type: 'mission/assign',
        missionId: 'm-3',
        assigneeId: 'hugo',
        start: '2025-03-14T11:15:00.000Z',
        end: '2025-03-14T11:25:00.000Z',
        due: null,
        actorId: 'claire',
      },
      { type: 'mission/accept', missionId: 'm-3', actorId: 'hugo' },
      { type: 'mission/accept', missionId: 'm-2', actorId: 'hugo' },
      { type: 'incident/close', incidentId: 'inc-1', actorId: 'hugo' },
      { type: 'mission/complete', missionId: 'm-1', actorId: 'ines' },
      { type: 'mission/complete', missionId: 'm-2', actorId: 'hugo' },
      { type: 'mission/complete', missionId: 'm-3', actorId: 'hugo' },
    ])

    expect(canal(state).readiness.status).toBe('ready')
    const authors = state.history
      .filter((event) => event.rotationId === 'rot-canal' && event.action === 'mission_done')
      .map((event) => event.actorId)
    expect(authors).toEqual(['ines', 'hugo', 'hugo'])
  })
})

describe('provider reports a stuck lock, host clears it before the arrival', () => {
  const report: RelaisAction = {
    type: 'incident/report',
    incident: {
      id: 'inc-serrure-canal',
      rotationId: 'rot-canal',
      kind: 'access',
      note: 'La serrure bloque à mi-course.',
      blocking: true,
      ownerId: 'claire',
    },
    actorId: 'ines',
  }
  const start = { ...workspace(), incidents: [] }
  const claire = start.people[0]

  it('puts the stuck lock at the top of the host dashboard', () => {
    const [first] = urgentAlerts(play(start, [report]), claire)

    expect(first).toMatchObject({
      code: 'blocking_incident',
      incidentId: 'inc-serrure-canal',
      detail: 'La serrure bloque à mi-course.',
    })
  })

  it('ends ready with the reason written on the sheet', () => {
    const state = play(start, [
      report,
      report,
      {
        type: 'mission/assign',
        missionId: 'm-3',
        assigneeId: 'hugo',
        start: '2025-03-14T11:15:00.000Z',
        end: '2025-03-14T11:25:00.000Z',
        due: null,
        actorId: 'claire',
      },
      { type: 'mission/accept', missionId: 'm-3', actorId: 'hugo' },
      { type: 'mission/accept', missionId: 'm-2', actorId: 'hugo' },
      { type: 'incident/close', incidentId: 'inc-serrure-canal', actorId: 'hugo' },
      { type: 'mission/complete', missionId: 'm-1', actorId: 'ines' },
      { type: 'mission/complete', missionId: 'm-2', actorId: 'hugo' },
      { type: 'mission/complete', missionId: 'm-3', actorId: 'hugo' },
    ])
    const view = canal(state)

    expect(state.incidents).toHaveLength(1)
    expect(urgentAlerts(state, claire)).toEqual([])
    expect(view.readiness.status).toBe('ready')
    expect(statusReason(view.readiness, view.missions, state.clock, view.property.timeZone)).toBe(
      'Les 3 étapes obligatoires sont terminées, la dernière à 09 h 08, et aucun incident bloquant n’est ouvert.',
    )
  })
})
