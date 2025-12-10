import type { Person, RelaisState } from '../src/domain/types'
import type { RelaisAction } from '../src/store/reducer'
import { canManageProperty } from '../src/store/selectors'

export type ClientAction = Exclude<RelaisAction, { type: 'state/replace' }>

const providerActions = new Set<RelaisAction['type']>([
  'mission/accept',
  'mission/decline',
  'mission/complete',
  'incident/report',
])

function propertyOfRotation(state: RelaisState, rotationId: string) {
  return state.rotations.find((rotation) => rotation.id === rotationId)?.propertyId
}

function propertyOfMission(state: RelaisState, missionId: string) {
  const mission = state.missions.find((task) => task.id === missionId)
  return mission ? propertyOfRotation(state, mission.rotationId) : undefined
}

function propertyOfAction(state: RelaisState, action: ClientAction) {
  switch (action.type) {
    case 'mission/assign':
    case 'mission/accept':
    case 'mission/decline':
    case 'mission/complete':
    case 'mission/release':
      return propertyOfMission(state, action.missionId)
    case 'incident/report':
      return propertyOfRotation(state, action.incident.rotationId)
    case 'incident/close':
    case 'incident/set-blocking': {
      const incident = state.incidents.find((report) => report.id === action.incidentId)
      return incident ? propertyOfRotation(state, incident.rotationId) : undefined
    }
    case 'booking/change-arrival':
    case 'booking/cancel':
      return state.bookings.find((booking) => booking.id === action.bookingId)?.propertyId
    case 'airbnb/mark-seen':
      return state.airbnb.events.find((event) => event.id === action.eventId)?.propertyId
    case 'airbnb/sync':
    case 'handoff/add-note':
      return null
  }
}

export function canPerform(state: RelaisState, person: Person, action: ClientAction) {
  const propertyId = propertyOfAction(state, action)
  if (propertyId === undefined) return false

  if (person.role === 'cleaner') {
    if (!providerActions.has(action.type)) return false
    if (action.type === 'incident/report') {
      return state.missions.some(
        (mission) =>
          mission.rotationId === action.incident.rotationId && mission.assigneeId === person.id,
      )
    }
    const mission = state.missions.find(
      (task) => 'missionId' in action && task.id === action.missionId,
    )
    return mission?.assigneeId === person.id
  }

  return propertyId === null || canManageProperty(person, propertyId)
}

export function withActor(action: ClientAction, actorId: string): ClientAction {
  return 'actorId' in action ? { ...action, actorId } : action
}
