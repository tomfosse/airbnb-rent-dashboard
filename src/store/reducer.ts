import { blockingLabels } from '../domain/readiness'
import { preparationDeadline } from '../domain/schedule'
import type { HistoryEvent, Incident, Mission, RelaisState } from '../domain/types'
import { addMinutes, formatDay, formatHour } from '../lib/time'

export type RelaisAction =
  | {
      type: 'mission/assign'
      missionId: string
      assigneeId: string
      start: string
      end: string
      due: string | null
      actorId: string
    }
  | { type: 'mission/accept'; missionId: string; actorId: string }
  | { type: 'mission/decline'; missionId: string; actorId: string }
  | { type: 'mission/complete'; missionId: string; actorId: string }
  | {
      type: 'incident/report'
      incident: Pick<Incident, 'rotationId' | 'kind' | 'note' | 'blocking' | 'ownerId'> & {
        id?: string
      }
      actorId: string
    }
  | { type: 'incident/close'; incidentId: string; actorId: string }
  | { type: 'incident/set-blocking'; incidentId: string; blocking: boolean; actorId: string }
  | { type: 'booking/change-arrival'; bookingId: string; checkIn: string; actorId: string }
  | { type: 'booking/cancel'; bookingId: string; actorId: string }
  | { type: 'mission/release'; missionId: string; actorId: string }
  | { type: 'handoff/add-note'; text: string; actorId: string }
  | { type: 'airbnb/sync' }
  | { type: 'airbnb/mark-seen'; eventId: string }
  | { type: 'state/replace'; state: RelaisState }

type NewEvent = Omit<HistoryEvent, 'id' | 'at'>

function personName(state: RelaisState, personId: string) {
  return state.people.find((person) => person.id === personId)?.name ?? 'Personne inconnue'
}

function timeZoneOf(state: RelaisState, rotationId: string) {
  const rotation = state.rotations.find((turnover) => turnover.id === rotationId)
  const property = state.properties.find((place) => place.id === rotation?.propertyId)
  return property?.timeZone ?? 'Europe/Paris'
}

function slotLabel(state: RelaisState, mission: Mission) {
  if (!mission.start || !mission.end) return 'Sans créneau'
  const timeZone = timeZoneOf(state, mission.rotationId)
  return `${formatDay(mission.start, timeZone)}, ${formatHour(mission.start, timeZone)} – ${formatHour(mission.end, timeZone)}`
}

function findMission(state: RelaisState, missionId: string) {
  const mission = state.missions.find((task) => task.id === missionId)
  if (!mission) throw new Error(`Unknown mission ${missionId}`)
  return mission
}

function updateMission(state: RelaisState, missionId: string, patch: Partial<Mission>) {
  return {
    ...state,
    missions: state.missions.map((mission) =>
      mission.id === missionId ? { ...mission, ...patch } : mission,
    ),
  }
}

function findIncident(state: RelaisState, incidentId: string) {
  const incident = state.incidents.find((report) => report.id === incidentId)
  if (!incident) throw new Error(`Unknown incident ${incidentId}`)
  return incident
}

function updateIncident(state: RelaisState, incidentId: string, patch: Partial<Incident>) {
  return {
    ...state,
    incidents: state.incidents.map((incident) =>
      incident.id === incidentId ? { ...incident, ...patch } : incident,
    ),
  }
}

function record(state: RelaisState, event: NewEvent): RelaisState {
  const at = addMinutes(state.clock, 1)
  return {
    ...state,
    clock: at,
    history: [...state.history, { ...event, id: `evt-${state.history.length + 1}`, at }],
  }
}

export function relaisReducer(state: RelaisState, action: RelaisAction): RelaisState {
  switch (action.type) {
    case 'mission/assign': {
      const next = updateMission(state, action.missionId, {
        assigneeId: action.assigneeId,
        start: action.start,
        end: action.end,
        due: action.due,
        status: action.assigneeId === action.actorId ? 'accepted' : 'proposed',
      })
      const mission = findMission(next, action.missionId)
      return record(next, {
        rotationId: mission.rotationId,
        action: 'mission_assigned',
        actorId: action.actorId,
        summary: `${mission.label} proposé à ${personName(state, action.assigneeId)}`,
        after: slotLabel(next, mission),
      })
    }
    case 'mission/accept': {
      const mission = findMission(state, action.missionId)
      return record(updateMission(state, mission.id, { status: 'accepted' }), {
        rotationId: mission.rotationId,
        action: 'mission_accepted',
        actorId: action.actorId,
        summary: `${mission.label} accepté par ${personName(state, action.actorId)}`,
      })
    }
    case 'mission/decline': {
      const mission = findMission(state, action.missionId)
      const next = updateMission(state, mission.id, {
        assigneeId: null,
        start: null,
        end: null,
        status: 'to_assign',
      })
      return record(next, {
        rotationId: mission.rotationId,
        action: 'mission_declined',
        actorId: action.actorId,
        summary: `${mission.label} refusé par ${personName(state, action.actorId)}`,
        before: slotLabel(state, mission),
      })
    }
    case 'mission/complete': {
      const mission = findMission(state, action.missionId)
      if (mission.status === 'done') return state
      const doneAt = addMinutes(state.clock, 1)
      return record(updateMission(state, mission.id, { status: 'done', doneAt }), {
        rotationId: mission.rotationId,
        action: 'mission_done',
        actorId: action.actorId,
        summary: `${mission.label} terminé par ${personName(state, action.actorId)}`,
      })
    }
    case 'incident/report': {
      const { id } = action.incident
      if (id && state.incidents.some((report) => report.id === id)) return state
      const reportedAt = addMinutes(state.clock, 1)
      const incident: Incident = {
        ...action.incident,
        id: id ?? `inc-${state.incidents.length + 1}`,
        reportedBy: action.actorId,
        reportedAt,
        closedAt: null,
        closedBy: null,
      }
      return record(
        { ...state, incidents: [...state.incidents, incident] },
        {
          rotationId: incident.rotationId,
          action: 'incident_reported',
          actorId: action.actorId,
          summary: `${blockingLabels[incident.kind]} signalé par ${personName(state, action.actorId)}`,
          after: incident.blocking ? 'Bloquant' : 'Non bloquant',
        },
      )
    }
    case 'incident/close': {
      const incident = findIncident(state, action.incidentId)
      if (incident.closedAt) return state
      const closedAt = addMinutes(state.clock, 1)
      return record(updateIncident(state, incident.id, { closedAt, closedBy: action.actorId }), {
        rotationId: incident.rotationId,
        action: 'incident_closed',
        actorId: action.actorId,
        summary: `${blockingLabels[incident.kind]} clôturé par ${personName(state, action.actorId)}`,
        before: 'Ouvert',
        after: 'Clôturé',
      })
    }
    case 'incident/set-blocking': {
      const incident = findIncident(state, action.incidentId)
      if (incident.blocking === action.blocking) return state
      return record(updateIncident(state, incident.id, { blocking: action.blocking }), {
        rotationId: incident.rotationId,
        action: 'incident_updated',
        actorId: action.actorId,
        summary: `${blockingLabels[incident.kind]} requalifié par ${personName(state, action.actorId)}`,
        before: incident.blocking ? 'Bloquant' : 'Non bloquant',
        after: action.blocking ? 'Bloquant' : 'Non bloquant',
      })
    }
    case 'booking/change-arrival': {
      const booking = state.bookings.find((stay) => stay.id === action.bookingId)
      const rotation = state.rotations.find((turnover) => turnover.arrivalId === action.bookingId)
      if (!booking || booking.checkIn === action.checkIn) return state

      const timeZone = rotation ? timeZoneOf(state, rotation.id) : 'Europe/Paris'
      const previousDeadline = preparationDeadline(booking.checkIn)
      const next: RelaisState = {
        ...state,
        bookings: state.bookings.map((stay) =>
          stay.id === booking.id ? { ...stay, checkIn: action.checkIn } : stay,
        ),
        missions: state.missions.map((mission) =>
          mission.rotationId === rotation?.id && mission.due === previousDeadline
            ? { ...mission, due: null }
            : mission,
        ),
      }
      return record(next, {
        rotationId: rotation?.id ?? null,
        action: 'arrival_changed',
        actorId: action.actorId,
        summary: `Heure d’arrivée modifiée par ${personName(state, action.actorId)}`,
        before: formatHour(booking.checkIn, timeZone),
        after: formatHour(action.checkIn, timeZone),
      })
    }
    case 'booking/cancel': {
      const booking = state.bookings.find((stay) => stay.id === action.bookingId)
      if (!booking || booking.status === 'cancelled') return state
      const rotation = state.rotations.find((turnover) => turnover.arrivalId === booking.id)
      const next: RelaisState = {
        ...state,
        bookings: state.bookings.map((stay) =>
          stay.id === booking.id ? { ...stay, status: 'cancelled' } : stay,
        ),
        missions: state.missions.map((mission) =>
          mission.rotationId === rotation?.id && mission.status !== 'done' && mission.assigneeId
            ? { ...mission, needsReview: true }
            : mission,
        ),
      }
      return record(next, {
        rotationId: rotation?.id ?? null,
        action: 'booking_cancelled',
        actorId: action.actorId,
        summary: `Réservation ${booking.id} annulée par ${personName(state, action.actorId)}`,
        before: 'Confirmée',
        after: 'Annulée',
      })
    }
    case 'mission/release': {
      const mission = findMission(state, action.missionId)
      const next = updateMission(state, mission.id, {
        assigneeId: null,
        start: null,
        end: null,
        status: 'to_assign',
        needsReview: false,
      })
      return record(next, {
        rotationId: mission.rotationId,
        action: 'mission_released',
        actorId: action.actorId,
        summary: `${mission.label} libéré par ${personName(state, action.actorId)}`,
        before: slotLabel(state, mission),
      })
    }
    case 'handoff/add-note': {
      const at = addMinutes(state.clock, 1)
      const note = {
        id: `note-${state.handoffNotes.length + 1}`,
        authorId: action.actorId,
        at,
        text: action.text,
      }
      return record(
        { ...state, handoffNotes: [...state.handoffNotes, note] },
        {
          rotationId: null,
          action: 'handoff_note',
          actorId: action.actorId,
          summary: `Note de passation ajoutée par ${personName(state, action.actorId)}`,
        },
      )
    }
    case 'airbnb/sync': {
      const { pending, events } = state.airbnb
      const fetched = pending.events.map((event) => ({ ...event, at: state.clock }))
      return {
        ...state,
        bookings: [...state.bookings, ...pending.bookings],
        airbnb: {
          lastSyncAt: state.clock,
          events: [...fetched, ...events],
          pending: { events: [], bookings: [] },
        },
      }
    }
    case 'airbnb/mark-seen':
      return {
        ...state,
        airbnb: {
          ...state.airbnb,
          events: state.airbnb.events.map((event) =>
            event.id === action.eventId ? { ...event, seen: true } : event,
          ),
        },
      }
    case 'state/replace':
      return action.state
  }
}
