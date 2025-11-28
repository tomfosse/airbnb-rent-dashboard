import { describe, expect, it } from 'vitest'
import { createDemoState } from '../data/demo'
import { nightsOf, payoutOf, stayTonight } from './airbnb'

const state = createDemoState()
const property = (id: string) => state.properties.find((place) => place.id === id)!
const booking = (id: string) => state.bookings.find((stay) => stay.id === id)!

describe('airbnb payouts', () => {
  it('counts nights from the local check-in and check-out dates', () => {
    expect(nightsOf(booking('RL-4822'), 'Europe/Paris')).toBe(4)
  })

  it('takes the host service fee off the nightly rate', () => {
    expect(payoutOf(booking('RL-4822'), property('saint-victor'))).toBe(524)
  })
})

describe('stayTonight', () => {
  it('finds the guest who sleeps in the listing tonight', () => {
    expect(stayTonight(state.bookings, property('castellane'), state.clock)?.id).toBe('RL-4818')
  })

  it('skips the guest who checks out this morning', () => {
    expect(stayTonight(state.bookings, property('joliette'), state.clock)?.id).toBe('RL-4849')
  })
})
