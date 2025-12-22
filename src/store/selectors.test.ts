import { describe, expect, it } from 'vitest'
import { workspace } from '../test/fixtures'
import { compareArrivals, upcomingArrivals, urgentAlerts } from './selectors'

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

describe('urgentAlerts', () => {
  it('puts the blocked access first and leaves out missions awaiting an answer', () => {
    const state = workspace()
    const alerts = urgentAlerts(state, state.people[0]).map((alert) => [alert.code, alert.label])

    expect(alerts).toEqual([
      ['blocking_incident', 'Accès bloqué'],
      ['unassigned', 'Accès voyageur vérifié sans responsable'],
    ])
  })

  it('warns when the preparation ends just before the deadline', () => {
    const state = workspace()
    const tight = {
      ...state,
      incidents: state.incidents.map((incident) => ({
        ...incident,
        closedAt: '2025-03-14T07:50:00.000Z',
      })),
      missions: state.missions.map((mission) =>
        mission.id === 'm-2'
          ? { ...mission, status: 'accepted' as const }
          : mission.id === 'm-3'
            ? {
                ...mission,
                assigneeId: 'hugo',
                start: '2025-03-14T14:05:00.000Z',
                end: '2025-03-14T14:15:00.000Z',
                status: 'accepted' as const,
              }
            : mission,
      ),
    }

    const alerts = urgentAlerts(tight, tight.people[0]).map((alert) => alert.label)

    expect(alerts).toEqual(['Marge de 15 min seulement'])
  })
})
