import { beforeEach, describe, expect, it } from 'vitest'
import { createDemoState } from '../data/demo'
import type { RelaisState } from '../domain/types'
import { relaisReducer } from './reducer'

let state: RelaisState

beforeEach(() => {
  state = createDemoState()
})

const missionById = (current: RelaisState, id: string) =>
  current.missions.find((mission) => mission.id === id)

describe('relaisReducer', () => {
  it('proposes a mission to someone else and confirms it when self assigned', () => {
    const proposed = relaisReducer(state, {
      type: 'mission/assign',
      missionId: 'm-studio-access',
      assigneeId: 'yanis',
      start: '2025-10-17T13:30:00+02:00',
      end: '2025-10-17T14:00:00+02:00',
      due: null,
      actorId: 'nora',
    })
    expect(missionById(proposed, 'm-studio-access')?.status).toBe('proposed')

    const selfAssigned = relaisReducer(state, {
      type: 'mission/assign',
      missionId: 'm-studio-access',
      assigneeId: 'nora',
      start: '2025-10-17T13:30:00+02:00',
      end: '2025-10-17T14:00:00+02:00',
      due: null,
      actorId: 'nora',
    })
    expect(missionById(selfAssigned, 'm-studio-access')?.status).toBe('accepted')
  })

  it('sends a declined mission back to assignment and keeps the old slot in history', () => {
    const next = relaisReducer(state, {
      type: 'mission/decline',
      missionId: 'm-vallon-cleaning',
      actorId: 'lucie',
    })

    expect(missionById(next, 'm-vallon-cleaning')).toMatchObject({
      status: 'to_assign',
      assigneeId: null,
      start: null,
    })
    expect(next.history.at(-1)).toMatchObject({
      action: 'mission_declined',
      actorId: 'lucie',
      before: 'ven. 17 oct., 14 h 30 – 16 h 30',
    })
  })

  it('moves the demo clock forward with each recorded event', () => {
    const next = relaisReducer(state, {
      type: 'mission/complete',
      missionId: 'm-studio-cleaning',
      actorId: 'lucie',
    })
    expect(Date.parse(next.clock)).toBeGreaterThan(Date.parse(state.clock))
    expect(next.history).toHaveLength(state.history.length + 1)
  })

  it('keeps the author and time when an incident is closed', () => {
    const next = relaisReducer(state, {
      type: 'incident/close',
      incidentId: 'inc-1',
      actorId: 'yanis',
    })
    const incident = next.incidents.find((report) => report.id === 'inc-1')

    expect(incident?.closedBy).toBe('yanis')
    expect(incident?.closedAt).toBe(next.clock)
    expect(next.history.at(-1)).toMatchObject({ action: 'incident_closed', actorId: 'yanis' })
  })

  it('records the blocking flag change with old and new values', () => {
    const next = relaisReducer(state, {
      type: 'incident/set-blocking',
      incidentId: 'inc-1',
      blocking: false,
      actorId: 'nora',
    })
    expect(next.history.at(-1)).toMatchObject({ before: 'Bloquant', after: 'Non bloquant' })
  })

  it('changes the arrival time without touching mission slots', () => {
    const next = relaisReducer(state, {
      type: 'booking/change-arrival',
      bookingId: 'RL-4837',
      checkIn: '2025-10-17T14:30:00+02:00',
      actorId: 'nora',
    })
    const booking = next.bookings.find((stay) => stay.id === 'RL-4837')
    const loftMissions = (current: RelaisState) =>
      current.missions.filter((mission) => mission.rotationId === 'rot-loft-1017')

    expect(booking?.checkIn).toBe('2025-10-17T14:30:00+02:00')
    expect(loftMissions(next).map((mission) => mission.end)).toEqual(
      loftMissions(state).map((mission) => mission.end),
    )
    expect(next.history.at(-1)).toMatchObject({ before: '15 h 00', after: '14 h 30' })
  })

  it('flags the open missions of a cancelled booking for review', () => {
    const next = relaisReducer(state, {
      type: 'booking/cancel',
      bookingId: 'RL-4858',
      actorId: 'nora',
    })
    const flagged = next.missions
      .filter((mission) => mission.needsReview)
      .map((mission) => mission.id)

    expect(next.bookings.find((booking) => booking.id === 'RL-4858')?.status).toBe('cancelled')
    expect(flagged).toEqual(['m-studio-1020-cleaning', 'm-studio-1020-inspection'])
  })

  it('removes a released mission from the review list', () => {
    const cancelled = relaisReducer(state, {
      type: 'booking/cancel',
      bookingId: 'RL-4858',
      actorId: 'nora',
    })
    const released = relaisReducer(cancelled, {
      type: 'mission/release',
      missionId: 'm-studio-1020-cleaning',
      actorId: 'nora',
    })

    expect(
      released.missions.find((mission) => mission.id === 'm-studio-1020-cleaning'),
    ).toMatchObject({
      assigneeId: null,
      needsReview: false,
    })
  })

  it('pulls the pending airbnb reservations and messages on sync', () => {
    const synced = relaisReducer(state, { type: 'airbnb/sync' })

    expect(synced.bookings.some((booking) => booking.id === 'RL-4884')).toBe(true)
    expect(synced.airbnb.events[0]).toMatchObject({ bookingId: 'RL-4884', at: state.clock })
    expect(synced.airbnb.lastSyncAt).toBe(state.clock)

    const again = relaisReducer(synced, { type: 'airbnb/sync' })
    expect(again.bookings).toHaveLength(synced.bookings.length)
  })

  it('keeps an airbnb event once it is marked as seen', () => {
    const [first] = state.airbnb.events
    const next = relaisReducer(state, { type: 'airbnb/mark-seen', eventId: first.id })

    expect(next.airbnb.events.find((event) => event.id === first.id)?.seen).toBe(true)
    expect(next.airbnb.events).toHaveLength(state.airbnb.events.length)
  })
})
