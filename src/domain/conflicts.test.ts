import { describe, expect, it } from 'vitest'
import { createDemoState } from '../data/demo'
import { findConflicts, findProviderOverlaps, slotsOverlap } from './conflicts'
import type { Mission } from './types'

const at = (time: string) => `2025-10-19T${time}:00+02:00`

const loftCleaning: Mission = {
  id: 'loft-cleaning',
  rotationId: 'rot-loft',
  kind: 'cleaning',
  label: 'Ménage',
  required: true,
  order: 1,
  assigneeId: 'lucie',
  start: at('11:00'),
  end: at('13:00'),
  due: null,
  status: 'accepted',
  instructions: '',
}

describe('slotsOverlap', () => {
  it('detects a slot starting before the other ends', () => {
    expect(
      slotsOverlap(
        { start: at('11:00'), end: at('13:00') },
        { start: at('12:30'), end: at('14:00') },
      ),
    ).toBe(true)
  })

  it('accepts back-to-back missions', () => {
    expect(
      slotsOverlap(
        { start: at('11:00'), end: at('13:00') },
        { start: at('13:00'), end: at('14:00') },
      ),
    ).toBe(false)
  })
})

describe('findConflicts', () => {
  it('only reports missions of the same provider', () => {
    const candidate = { missionId: 'studio', start: at('12:00'), end: at('13:30') }
    expect(findConflicts([loftCleaning], { ...candidate, assigneeId: 'lucie' })).toHaveLength(1)
    expect(findConflicts([loftCleaning], { ...candidate, assigneeId: 'malik' })).toHaveLength(0)
  })

  it('ignores finished missions and the mission being edited', () => {
    const candidate = { assigneeId: 'lucie', start: at('12:00'), end: at('13:30') }
    expect(
      findConflicts([{ ...loftCleaning, status: 'done' }], { ...candidate, missionId: 'x' }),
    ).toHaveLength(0)
    expect(
      findConflicts([loftCleaning], { ...candidate, missionId: 'loft-cleaning' }),
    ).toHaveLength(0)
  })
})

describe('findProviderOverlaps', () => {
  it('finds lucie booked at the studio and cours julien on october 20', () => {
    const overlaps = findProviderOverlaps(createDemoState().missions)

    expect(overlaps).toHaveLength(1)
    expect(overlaps[0]).toMatchObject({
      assigneeId: 'lucie',
      first: { id: 'm-studio-1020-cleaning' },
      second: { id: 'm-julien-1020-cleaning' },
    })
  })
})
