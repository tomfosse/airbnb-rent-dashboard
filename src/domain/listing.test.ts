import { describe, expect, it } from 'vitest'
import { createDemoState } from '../data/demo'
import { monthNights, monthRevenue, punctuality } from './listing'

const state = createDemoState()
const property = (id: string) => state.properties.find((place) => place.id === id)!
const rotationsOf = (id: string) => state.rotations.filter((rotation) => rotation.propertyId === id)

describe('monthNights', () => {
  it('counts the booked nights of the whole month, past ones included', () => {
    expect(monthNights(state.bookings, property('studio-panier'), state.clock)).toEqual({
      booked: 22,
      length: 31,
    })
  })
})

describe('monthRevenue', () => {
  it('splits the payouts of the month between paid and expected', () => {
    expect(monthRevenue(state.bookings, property('loft-prado'), state.clock, new Set())).toEqual({
      expected: 2955,
      paid: 1829,
    })
  })

  it('counts a payout as paid as soon as Airbnb sends it', () => {
    const revenue = monthRevenue(
      state.bookings,
      property('saint-victor'),
      state.clock,
      new Set(['RL-4822']),
    )
    expect(revenue).toEqual({ expected: 524, paid: 524 })
  })
})

describe('punctuality', () => {
  it('counts the preparations finished on time and the average delay of the others', () => {
    expect(punctuality(rotationsOf('studio-panier'))).toEqual({
      total: 4,
      onTime: 2,
      averageDelay: 28,
    })
  })

  it('stays at zero when the listing has no finished preparation yet', () => {
    expect(punctuality(rotationsOf('goudes'))).toEqual({ total: 0, onTime: 0, averageDelay: 0 })
  })
})
