import { describe, expect, it } from 'vitest'
import { evaluateReadiness } from './readiness'
import type { Incident, Mission } from './types'

const checkIn = '2025-10-17T15:00:00+02:00'
const now = '2025-10-17T09:40:00+02:00'

function mission(overrides: Partial<Mission>): Mission {
  return {
    id: 'cleaning',
    rotationId: 'rot',
    kind: 'cleaning',
    label: 'Ménage',
    required: true,
    order: 1,
    assigneeId: 'lucie',
    start: '2025-10-17T11:00:00+02:00',
    end: '2025-10-17T12:30:00+02:00',
    due: null,
    status: 'accepted',
    instructions: '',
    ...overrides,
  }
}

const lockStuck: Incident = {
  id: 'inc',
  rotationId: 'rot',
  kind: 'access',
  note: 'Serrure bloquée',
  blocking: true,
  ownerId: 'nora',
  reportedBy: 'lucie',
  reportedAt: '2025-10-17T09:05:00+02:00',
  closedAt: null,
  closedBy: null,
}

describe('evaluateReadiness', () => {
  it('is ready when every required step is done and nothing blocks', () => {
    const readiness = evaluateReadiness({
      checkIn,
      now,
      missions: [
        mission({ status: 'done' }),
        mission({ id: 'bed', required: false, status: 'to_assign' }),
      ],
      incidents: [],
    })
    expect(readiness.status).toBe('ready')
  })

  it('stays at risk while a blocking incident is open even if steps are done', () => {
    const readiness = evaluateReadiness({
      checkIn,
      now,
      missions: [mission({ status: 'done' })],
      incidents: [lockStuck],
    })
    expect(readiness.status).toBe('at_risk')
  })

  it('puts the blocking incident before missing assignments', () => {
    const readiness = evaluateReadiness({
      checkIn,
      now,
      missions: [
        mission({ id: 'access', assigneeId: null, start: null, end: null, status: 'to_assign' }),
      ],
      incidents: [lockStuck],
    })
    expect(readiness.status).toBe('at_risk')
    expect(readiness.causes[0].code).toBe('blocking_incident')
  })

  it('needs organizing while a mission waits for confirmation', () => {
    const readiness = evaluateReadiness({
      checkIn,
      now,
      missions: [mission({ status: 'proposed' })],
      incidents: [],
    })
    expect(readiness.status).toBe('to_organize')
  })

  it('is planned once remaining steps are confirmed', () => {
    const readiness = evaluateReadiness({ checkIn, now, missions: [mission({})], incidents: [] })
    expect(readiness.status).toBe('planned')
  })

  it('ignores closed incidents', () => {
    const readiness = evaluateReadiness({
      checkIn,
      now,
      missions: [mission({ status: 'done' })],
      incidents: [{ ...lockStuck, closedAt: '2025-10-17T11:00:00+02:00', closedBy: 'yanis' }],
    })
    expect(readiness.status).toBe('ready')
  })
})
