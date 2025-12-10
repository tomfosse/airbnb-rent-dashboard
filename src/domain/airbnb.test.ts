import { describe, expect, it } from 'vitest'
import { workspace } from '../test/fixtures'
import { bookedNights, nightsOf, payoutOf, stayTonight } from './airbnb'

const state = workspace()
const property = (id: string) => state.properties.find((place) => place.id === id)!
const booking = (id: string) => state.bookings.find((stay) => stay.id === id)!

describe('airbnb payouts', () => {
  it('counts nights from the local check-in and check-out dates', () => {
    expect(nightsOf(booking('B-1'), 'Europe/Paris')).toBe(4)
  })

  it('takes the host service fee off the nightly rate', () => {
    expect(payoutOf(booking('B-2'), property('canal'))).toBe(262)
    expect(payoutOf(booking('B-3'), property('halles'))).toBe(349)
  })
})

describe('stayTonight', () => {
  it('skips the guest who checks out this morning', () => {
    expect(stayTonight(state.bookings, property('canal'), state.clock)?.id).toBe('B-2')
  })

  it('finds nobody when the next guest only arrives tomorrow', () => {
    expect(stayTonight(state.bookings, property('halles'), state.clock)).toBeUndefined()
  })
})

describe('bookedNights', () => {
  it('marks the nights of the coming week that already have a guest', () => {
    expect(bookedNights(state.bookings, property('canal'), state.clock)).toEqual([
      true,
      true,
      true,
      false,
      false,
      false,
      false,
    ])
    expect(bookedNights(state.bookings, property('halles'), state.clock)).toEqual([
      false,
      true,
      true,
      true,
      false,
      false,
      false,
    ])
  })
})
