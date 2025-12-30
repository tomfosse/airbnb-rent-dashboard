import { evaluateReadiness } from '../domain/readiness'
import type { CauseCode, RotationReadiness } from '../domain/readiness'
import type {
  Booking,
  Incident,
  Mission,
  Person,
  Property,
  RelaisState,
  Rotation,
} from '../domain/types'
import { addMinutes, isBefore } from '../lib/time'

export interface RotationView {
  rotation: Rotation
  property: Property
  arrival: Booking
  departure?: Booking
  missions: Mission[]
  incidents: Incident[]
  readiness: RotationReadiness
}

export function buildRotationView(state: RelaisState, rotation: Rotation): RotationView | null {
  const property = state.properties.find((place) => place.id === rotation.propertyId)
  const arrival = state.bookings.find((booking) => booking.id === rotation.arrivalId)
  if (!property || !arrival) return null

  const departure = state.bookings.find((booking) => booking.id === rotation.departureId)
  const missions = state.missions
    .filter((mission) => mission.rotationId === rotation.id)
    .sort((a, b) => a.order - b.order)
  const incidents = state.incidents.filter((incident) => incident.rotationId === rotation.id)
  const readiness = evaluateReadiness({
    checkIn: arrival.checkIn,
    missions,
    incidents,
    now: state.clock,
  })

  return { rotation, property, arrival, departure, missions, incidents, readiness }
}

export function canManageProperty(person: Person, propertyId: string) {
  return person.role === 'host' || person.propertyIds.includes(propertyId)
}

export function rotationViews(state: RelaisState, person: Person) {
  return state.rotations
    .filter((rotation) => canManageProperty(person, rotation.propertyId))
    .map((rotation) => buildRotationView(state, rotation))
    .filter((view): view is RotationView => view !== null)
}

export function upcomingArrivals(state: RelaisState, person: Person, hours = 24) {
  const until = addMinutes(state.clock, hours * 60)
  return rotationViews(state, person).filter(
    ({ arrival }) =>
      arrival.status === 'confirmed' &&
      !isBefore(arrival.checkIn, state.clock) &&
      isBefore(arrival.checkIn, until),
  )
}

const riskRank = (view: RotationView) => (view.readiness.status === 'at_risk' ? 0 : 1)

export function compareArrivals(a: RotationView, b: RotationView) {
  return riskRank(a) - riskRank(b) || Date.parse(a.arrival.checkIn) - Date.parse(b.arrival.checkIn)
}

export interface DepartureView {
  booking: Booking
  property: Property
  nextRotationId?: string
}

export function upcomingDepartures(state: RelaisState, person: Person, hours = 24) {
  const until = addMinutes(state.clock, hours * 60)
  return state.bookings
    .filter(
      (booking) =>
        booking.status === 'confirmed' &&
        canManageProperty(person, booking.propertyId) &&
        !isBefore(booking.checkOut, state.clock) &&
        isBefore(booking.checkOut, until),
    )
    .map((booking): DepartureView | null => {
      const property = state.properties.find((place) => place.id === booking.propertyId)
      if (!property) return null
      const nextRotation = state.rotations.find((rotation) => rotation.departureId === booking.id)
      return { booking, property, nextRotationId: nextRotation?.id }
    })
    .filter((view): view is DepartureView => view !== null)
    .sort((a, b) => Date.parse(a.booking.checkOut) - Date.parse(b.booking.checkOut))
}

export interface AssignedMission {
  mission: Mission
  property: Property
  arrival: Booking
}

export function missionsAssignedTo(state: RelaisState, personId: string) {
  return state.missions
    .filter((mission) => mission.assigneeId === personId)
    .map((mission): AssignedMission | null => {
      const rotation = state.rotations.find((turnover) => turnover.id === mission.rotationId)
      const property = state.properties.find((place) => place.id === rotation?.propertyId)
      const arrival = state.bookings.find((booking) => booking.id === rotation?.arrivalId)
      if (!property || !arrival || arrival.status !== 'confirmed') return null
      return { mission, property, arrival }
    })
    .filter((assigned): assigned is AssignedMission => assigned !== null)
    .sort(
      (a, b) =>
        Date.parse(a.mission.start ?? a.arrival.checkIn) -
        Date.parse(b.mission.start ?? b.arrival.checkIn),
    )
}

export function missionsToReview(state: RelaisState, person: Person) {
  return state.missions
    .filter((mission) => mission.needsReview)
    .map((mission) => {
      const rotation = state.rotations.find((turnover) => turnover.id === mission.rotationId)
      const property = state.properties.find((place) => place.id === rotation?.propertyId)
      return property && canManageProperty(person, property.id) ? { mission, property } : null
    })
    .filter((review): review is { mission: Mission; property: Property } => review !== null)
}

export const LOW_MARGIN_MINUTES = 30

export type AlertCode = Exclude<CauseCode, 'awaiting_confirmation'> | 'low_margin'

const alertOrder: Record<AlertCode, number> = {
  blocking_incident: 0,
  overdue: 1,
  late_finish: 2,
  unassigned: 3,
  no_slot: 4,
  low_margin: 5,
}

export interface UrgentAlert {
  key: string
  code: AlertCode
  label: string
  detail?: string
  view: RotationView
  missionId?: string
  incidentId?: string
}

function alertsOf(view: RotationView): UrgentAlert[] {
  const key = view.rotation.id
  const alerts = view.readiness.causes
    .filter((cause) => cause.code !== 'awaiting_confirmation')
    .map(
      (cause): UrgentAlert => ({
        key: `${key}-${cause.code}-${cause.missionId ?? cause.incidentId ?? ''}`,
        code: cause.code as AlertCode,
        label: cause.label,
        detail: view.incidents.find((incident) => incident.id === cause.incidentId)?.note,
        view,
        missionId: cause.missionId,
        incidentId: cause.incidentId,
      }),
    )
  const { margin } = view.readiness
  if (margin.kind === 'known' && margin.minutes >= 0 && margin.minutes < LOW_MARGIN_MINUTES) {
    alerts.push({
      key: `${key}-low_margin`,
      code: 'low_margin',
      label: `Marge de ${margin.minutes} min seulement`,
      view,
    })
  }
  return alerts
}

export function urgentAlerts(state: RelaisState, person: Person) {
  return upcomingArrivals(state, person)
    .flatMap(alertsOf)
    .sort(
      (a, b) =>
        alertOrder[a.code] - alertOrder[b.code] ||
        Date.parse(a.view.readiness.deadline) - Date.parse(b.view.readiness.deadline),
    )
}
