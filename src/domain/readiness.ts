import { isBefore } from '../lib/time'
import { missionDue } from './schedule'
import type { Incident, Mission } from './types'

export type Readiness = 'ready' | 'at_risk' | 'to_organize' | 'planned'

export const readinessLabels: Record<Readiness, string> = {
  ready: 'Prêt',
  at_risk: 'À risque',
  to_organize: 'À organiser',
  planned: 'Planifié',
}

export type CauseCode =
  | 'blocking_incident'
  | 'overdue'
  | 'late_finish'
  | 'unassigned'
  | 'no_slot'
  | 'awaiting_confirmation'

export interface Cause {
  code: CauseCode
  label: string
  missionId?: string
  incidentId?: string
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

export function evaluateReadiness({ checkIn, missions, incidents, now }: RotationSnapshot) {
  const pending = missions.filter((mission) => mission.required && mission.status !== 'done')
  const blockingIncidents = incidents.filter((incident) => incident.blocking && !incident.closedAt)

  const riskCauses: Cause[] = [
    ...blockingIncidents.map(
      (incident): Cause => ({
        code: 'blocking_incident',
        label: 'Incident bloquant',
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
  ]

  const organizeCauses = pending
    .map(organizeCause)
    .filter((cause): cause is Cause => cause !== null)

  let status: Readiness = 'planned'
  if (pending.length === 0 && blockingIncidents.length === 0) status = 'ready'
  else if (riskCauses.length > 0) status = 'at_risk'
  else if (organizeCauses.length > 0) status = 'to_organize'

  return { status, causes: [...riskCauses, ...organizeCauses] }
}
