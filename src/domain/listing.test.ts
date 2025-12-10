import { describe, expect, it } from 'vitest'
import { workspace } from '../test/fixtures'
import type { Rotation } from './types'
import { monthNights, monthRevenue, punctuality } from './listing'

const state = workspace()
const canal = state.properties.find((place) => place.id === 'canal')!

const finished = (id: string, delayMinutes: number): Rotation => ({
  id,
  propertyId: 'canal',
  arrivalId: id,
  outcome: { readyAt: '2025-03-01T14:00:00.000Z', delayMinutes, cause: null },
})

describe('monthNights', () => {
  it('counts the booked nights of the whole month, past ones included', () => {
    expect(monthNights(state.bookings, canal, state.clock)).toEqual({ booked: 7, length: 31 })
  })
})

describe('monthRevenue', () => {
  it('splits the payouts of the month between paid and expected', () => {
    expect(monthRevenue(state.bookings, canal, state.clock, new Set())).toEqual({
      expected: 611,
      paid: 349,
    })
  })

  it('counts a payout as paid as soon as Airbnb sends it', () => {
    expect(monthRevenue(state.bookings, canal, state.clock, new Set(['B-2']))).toEqual({
      expected: 611,
      paid: 611,
    })
  })
})

describe('punctuality', () => {
  it('counts the preparations finished on time and the average delay of the others', () => {
    const rotations = [
      finished('r-1', 0),
      finished('r-2', 20),
      finished('r-3', 0),
      finished('r-4', 35),
    ]
    expect(punctuality(rotations)).toEqual({ total: 4, onTime: 2, averageDelay: 28 })
  })

  it('stays at zero when the listing has no finished preparation yet', () => {
    expect(punctuality(state.rotations)).toEqual({ total: 0, onTime: 0, averageDelay: 0 })
  })
})
