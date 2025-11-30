import type { AirbnbEventKind, IncidentKind, MissionStatus, Role } from './types'

export const roleLabels: Record<Role, string> = {
  host: 'Hôte',
  cohost: 'Co-hôte',
  cleaner: 'Prestataire ménage',
}

export const missionStatusLabels: Record<MissionStatus, string> = {
  to_assign: 'À attribuer',
  proposed: 'Proposée',
  accepted: 'Confirmée',
  done: 'Terminée',
}

export const incidentKindLabels: Record<IncidentKind, string> = {
  access: 'Problème d’accès',
  damage: 'Dégât',
  water: 'Fuite d’eau',
  supplies: 'Linge ou fournitures',
  other: 'Autre',
}

export const airbnbEventLabels: Record<AirbnbEventKind, string> = {
  reservation_created: 'Nouvelle réservation',
  reservation_changed: 'Réservation modifiée',
  reservation_cancelled: 'Réservation annulée',
  guest_message: 'Message voyageur',
  payout_sent: 'Versement',
}
