export type Role = 'host' | 'cohost' | 'cleaner'

export interface Person {
  id: string
  name: string
  role: Role
  phone: string
  propertyIds: string[]
}

export type StepKind = 'cleaning' | 'inspection' | 'access' | 'linen' | 'baby_bed' | 'maintenance'

export interface StepTemplate {
  kind: StepKind
  label: string
  required: boolean
  durationMinutes: number
}

export interface Property {
  id: string
  name: string
  address: string
  timeZone: string
  steps: StepTemplate[]
}

export type BookingStatus = 'confirmed' | 'cancelled'

export interface Booking {
  id: string
  propertyId: string
  guestName: string
  guests: number
  checkIn: string
  checkOut: string
  status: BookingStatus
}

export interface RotationOutcome {
  readyAt: string
  delayMinutes: number
  cause: string | null
}

export interface Rotation {
  id: string
  propertyId: string
  arrivalId: string
  departureId?: string
  outcome?: RotationOutcome
}

export type MissionStatus = 'to_assign' | 'proposed' | 'accepted' | 'done'

export interface Mission {
  id: string
  rotationId: string
  kind: StepKind
  label: string
  required: boolean
  order: number
  assigneeId: string | null
  start: string | null
  end: string | null
  due: string | null
  status: MissionStatus
  instructions: string
  needsReview?: boolean
}

export type IncidentKind = 'access' | 'damage' | 'water' | 'supplies' | 'other'

export interface Incident {
  id: string
  rotationId: string
  kind: IncidentKind
  note: string
  blocking: boolean
  ownerId: string
  reportedBy: string
  reportedAt: string
  closedAt: string | null
  closedBy: string | null
}

export type HistoryAction =
  | 'mission_assigned'
  | 'mission_accepted'
  | 'mission_declined'
  | 'mission_done'
  | 'mission_released'
  | 'incident_reported'
  | 'incident_updated'
  | 'incident_closed'
  | 'arrival_changed'
  | 'booking_cancelled'
  | 'handoff_note'

export interface HistoryEvent {
  id: string
  rotationId: string | null
  action: HistoryAction
  actorId: string
  at: string
  summary: string
  before?: string
  after?: string
}

export interface HandoffNote {
  id: string
  authorId: string
  at: string
  text: string
}

export interface RelaisState {
  clock: string
  people: Person[]
  properties: Property[]
  bookings: Booking[]
  rotations: Rotation[]
  missions: Mission[]
  incidents: Incident[]
  history: HistoryEvent[]
  handoffNotes: HandoffNote[]
}
