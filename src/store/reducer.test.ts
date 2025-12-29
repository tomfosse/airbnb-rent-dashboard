import { beforeEach, describe, expect, it } from 'vitest'
import type { RelaisState } from '../domain/types'
import { workspace } from '../test/fixtures'
import { relaisReducer } from './reducer'

let state: RelaisState

beforeEach(() => {
  state = workspace()
})

const missionById = (current: RelaisState, id: string) =>
  current.missions.find((mission) => mission.id === id)

describe('relaisReducer', () => {
  it('proposes a mission to someone else and confirms it when self assigned', () => {
    const slot = { start: '2025-03-14T11:15:00.000Z', end: '2025-03-14T11:25:00.000Z', due: null }
    const proposed = relaisReducer(state, {
      type: 'mission/assign',
      missionId: 'm-3',
      assigneeId: 'paul',
      ...slot,
      actorId: 'claire',
    })
    expect(missionById(proposed, 'm-3')?.status).toBe('proposed')

    const selfAssigned = relaisReducer(state, {
      type: 'mission/assign',
      missionId: 'm-3',
      assigneeId: 'claire',
      ...slot,
      actorId: 'claire',
    })
    expect(missionById(selfAssigned, 'm-3')?.status).toBe('accepted')
  })

  it('sends a declined mission back to assignment and keeps the old slot in history', () => {
    const next = relaisReducer(state, {
      type: 'mission/decline',
      missionId: 'm-2',
      actorId: 'hugo',
    })

    expect(missionById(next, 'm-2')).toMatchObject({
      status: 'to_assign',
      assigneeId: null,
      start: null,
    })
    expect(next.history.at(-1)).toMatchObject({
      action: 'mission_declined',
      actorId: 'hugo',
      before: 'ven. 14 mars, 12 h 00 – 12 h 15',
    })
  })

  it('moves the clock forward with each recorded event', () => {
    const next = relaisReducer(state, {
      type: 'mission/complete',
      missionId: 'm-1',
      actorId: 'ines',
    })
    expect(Date.parse(next.clock)).toBeGreaterThan(Date.parse(state.clock))
    expect(next.history).toHaveLength(state.history.length + 1)
  })

  it('records when a step was actually finished', () => {
    const next = relaisReducer(state, {
      type: 'mission/complete',
      missionId: 'm-1',
      actorId: 'ines',
    })
    const cleaning = next.missions.find((mission) => mission.id === 'm-1')!

    expect(cleaning.doneAt).toBe('2025-03-14T08:01:00.000Z')
    expect(cleaning.end).toBe('2025-03-14T10:45:00.000Z')
  })

  it('ignores a step finished twice', () => {
    const action = { type: 'mission/complete', missionId: 'm-1', actorId: 'ines' } as const
    const once = relaisReducer(state, action)

    expect(relaisReducer(once, action)).toBe(once)
  })

  it('does not create the same incident twice when it is sent again', () => {
    const action = {
      type: 'incident/report',
      incident: {
        id: 'inc-5d0c1f8e',
        rotationId: 'rot-canal',
        kind: 'water',
        note: 'Fuite sous l’évier',
        blocking: true,
        ownerId: 'claire',
      },
      actorId: 'ines',
    } as const
    const once = relaisReducer(state, action)
    const twice = relaisReducer(once, action)

    expect(twice).toBe(once)
    expect(twice.incidents.filter((incident) => incident.id === 'inc-5d0c1f8e')).toHaveLength(1)
  })

  it('keeps the author and time when an incident is closed', () => {
    const next = relaisReducer(state, {
      type: 'incident/close',
      incidentId: 'inc-1',
      actorId: 'hugo',
    })
    const incident = next.incidents.find((report) => report.id === 'inc-1')

    expect(incident?.closedBy).toBe('hugo')
    expect(incident?.closedAt).toBe(next.clock)
    expect(next.history.at(-1)).toMatchObject({ action: 'incident_closed', actorId: 'hugo' })
  })

  it('records the blocking flag change with old and new values', () => {
    const next = relaisReducer(state, {
      type: 'incident/set-blocking',
      incidentId: 'inc-1',
      blocking: false,
      actorId: 'claire',
    })
    expect(next.history.at(-1)).toMatchObject({ before: 'Bloquant', after: 'Non bloquant' })
  })

  it('changes the arrival time without touching mission slots', () => {
    const next = relaisReducer(state, {
      type: 'booking/change-arrival',
      bookingId: 'B-2',
      checkIn: '2025-03-14T14:30:00.000Z',
      actorId: 'claire',
    })
    const canalMissions = (current: RelaisState) =>
      current.missions.filter((mission) => mission.rotationId === 'rot-canal')

    expect(next.bookings.find((stay) => stay.id === 'B-2')?.checkIn).toBe(
      '2025-03-14T14:30:00.000Z',
    )
    expect(canalMissions(next).map((mission) => mission.end)).toEqual(
      canalMissions(state).map((mission) => mission.end),
    )
    expect(next.history.at(-1)).toMatchObject({ before: '16 h 00', after: '15 h 30' })
  })

  it('flags the assigned missions of a cancelled booking for review', () => {
    const next = relaisReducer(state, {
      type: 'booking/cancel',
      bookingId: 'B-2',
      actorId: 'claire',
    })
    const flagged = next.missions
      .filter((mission) => mission.needsReview)
      .map((mission) => mission.id)

    expect(next.bookings.find((booking) => booking.id === 'B-2')?.status).toBe('cancelled')
    expect(flagged).toEqual(['m-1', 'm-2'])
  })

  it('removes a released mission from the review list', () => {
    const cancelled = relaisReducer(state, {
      type: 'booking/cancel',
      bookingId: 'B-2',
      actorId: 'claire',
    })
    const released = relaisReducer(cancelled, {
      type: 'mission/release',
      missionId: 'm-1',
      actorId: 'claire',
    })

    expect(missionById(released, 'm-1')).toMatchObject({ assigneeId: null, needsReview: false })
  })

  it('pulls the pending airbnb reservations and messages on sync', () => {
    const synced = relaisReducer(state, { type: 'airbnb/sync' })

    expect(synced.bookings.some((booking) => booking.id === 'B-4')).toBe(true)
    expect(synced.airbnb.events[0]).toMatchObject({ bookingId: 'B-4', at: state.clock })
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
