import { describe, expect, it } from 'vitest'
import { workspace } from '../test/fixtures'
import { compareArrivals, upcomingArrivals } from './selectors'

function withHallesArrivingFirst() {
  const state = workspace()
  return {
    ...state,
    bookings: state.bookings.map((booking) =>
      booking.id === 'B-3' ? { ...booking, checkIn: '2025-03-14T14:00:00.000Z' } : booking,
    ),
  }
}

describe('upcomingArrivals', () => {
  it('lists at risk arrivals first, then the others by arrival time', () => {
    const state = withHallesArrivingFirst()
    const claire = state.people[0]
    const arrivals = upcomingArrivals(state, claire)
      .sort(compareArrivals)
      .map((view) => [view.property.id, view.readiness.status])

    expect(arrivals).toEqual([
      ['canal', 'at_risk'],
      ['halles', 'to_organize'],
    ])
  })

  it('only shows the properties assigned to a co-host', () => {
    const state = withHallesArrivingFirst()
    const hugo = state.people.find((person) => person.id === 'hugo')!
    const propertyIds = upcomingArrivals(state, hugo).map((view) => view.property.id)

    expect(propertyIds).toEqual(['canal'])
  })

  it('leaves out arrivals beyond the next 24 hours', () => {
    const state = workspace()
    const propertyIds = upcomingArrivals(state, state.people[0]).map((view) => view.property.id)

    expect(propertyIds).toEqual(['canal'])
  })
})
