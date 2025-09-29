import { formatDuration, isBefore } from '../lib/time'
import { missionDue, preparationDeadline, preparationMargin } from './schedule'
import type { PreparationMargin } from './schedule'
import type { Incident, IncidentKind, Mission } from './types'

export type Readiness = 'ready' | 'at_risk' | 'to_organize' | 'planned'

export const readinessLabels: Record<Readiness, string> = {
  ready: 'Prêt',
  at_risk: 'À risque',
  to_organize: 'À organiser',
  planned: 'Planifié',
}

export const blockingLabels: Record<IncidentKind, string> = {
  access: 'Accès bloqué',
  damage: 'Dégât à vérifier',
  water: 'Fuite d’eau',
  supplies: 'Linge ou fournitures manquants',
  other: 'Incident bloquant',
}

export type CauseCode =
  | 'blocking_incident'
  | 'overdue'
  | 'late_finish'
  | 'unassigned'
  | 'no_slot'
  | 'awaiting_confirmation'

const urgency: Record<CauseCode, number> = {
  blocking_incident: 0,
  overdue: 1,
  late_finish: 2,
  unassigned: 3,
  no_slot: 4,
  awaiting_confirmation: 5,
}

export interface Cause {
  code: CauseCode
  label: string
  missionId?: string
  incidentId?: string
}

export interface RotationReadiness {
  status: Readiness
  causes: Cause[]
  deadline: string
  margin: PreparationMargin
}

interface RotationSnapshot {
  checkIn: string
  missions: Mission[]
  incidents: Incident[]
  now: string
}

function organizeCause(mission: Mission): Cause | null {
  if (!mission.assigneeId) {
    return { code: 'unassigned', label: `${mission.label} sans responsable`, missionId: mission.id }
  }
  if (!mission.start || !mission.end) {
    return { code: 'no_slot', label: `${mission.label} sans créneau`, missionId: mission.id }
  }
  if (mission.status === 'proposed') {
    return {
      code: 'awaiting_confirmation',
      label: `${mission.label} en attente de confirmation`,
      missionId: mission.id,
    }
  }
  return null
}

export function isRiskCause(cause: Cause) {
  return urgency[cause.code] <= urgency.late_finish
}

export function evaluateReadiness({
  checkIn,
  missions,
  incidents,
  now,
}: RotationSnapshot): RotationReadiness {
  const pending = missions.filter((mission) => mission.required && mission.status !== 'done')
  const blockingIncidents = incidents.filter((incident) => incident.blocking && !incident.closedAt)
  const margin = preparationMargin(checkIn, missions)
  const deadline = preparationDeadline(checkIn)

  const causes: Cause[] = [
    ...blockingIncidents.map(
      (incident): Cause => ({
        code: 'blocking_incident',
        label: blockingLabels[incident.kind],
        incidentId: incident.id,
      }),
    ),
    ...pending
      .filter((mission) => isBefore(missionDue(mission, checkIn), now))
      .map(
        (mission): Cause => ({
          code: 'overdue',
          label: `${mission.label} en retard`,
          missionId: mission.id,
        }),
      ),
    ...pending.map(organizeCause).filter((cause): cause is Cause => cause !== null),
  ]

  if (margin.kind === 'known' && margin.minutes < 0) {
    causes.push({
      code: 'late_finish',
      label: `Préparation terminée ${formatDuration(margin.minutes)} après l’heure limite`,
    })
  }

  causes.sort((a, b) => urgency[a.code] - urgency[b.code])

  let status: Readiness = 'planned'
  if (pending.length === 0 && blockingIncidents.length === 0) status = 'ready'
  else if (causes.some(isRiskCause)) status = 'at_risk'
  else if (causes.length > 0) status = 'to_organize'

  return { status, causes, deadline, margin }
}
