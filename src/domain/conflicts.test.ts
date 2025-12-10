import { describe, expect, it } from 'vitest'
import { workspace } from '../test/fixtures'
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
  it('finds ines booked at the canal and the halles at the same time', () => {
    const missions = workspace().missions.map((mission) =>
      mission.id === 'm-4'
        ? {
            ...mission,
            assigneeId: 'ines',
            start: '2025-03-14T10:00:00.000Z',
            end: '2025-03-14T11:30:00.000Z',
            status: 'accepted' as const,
          }
        : mission,
    )
    const overlaps = findProviderOverlaps(missions)

    expect(overlaps).toHaveLength(1)
    expect(overlaps[0]).toMatchObject({
      assigneeId: 'ines',
      first: { id: 'm-1' },
      second: { id: 'm-4' },
    })
  })

  it('finds nothing when each person has one slot at a time', () => {
    expect(findProviderOverlaps(workspace().missions)).toEqual([])
  })
})
