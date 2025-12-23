import { formatDay, formatDuration, formatHour, isSameDay } from '../lib/time'
import { isRiskCause } from './readiness'
import type { RotationReadiness } from './readiness'
import type { Mission } from './types'

export const READY_RULE =
  'Une arrivée est prête quand toutes les étapes obligatoires sont terminées et qu’aucun incident bloquant n’est ouvert.'

export function momentLabel(iso: string, now: string, timeZone: string) {
  const hour = formatHour(iso, timeZone)
  return isSameDay(iso, now, timeZone) ? `à ${hour}` : `le ${formatDay(iso, timeZone)} à ${hour}`
}

function lastFinished(missions: Mission[]) {
  return missions
    .map((mission) => mission.doneAt)
    .filter((doneAt): doneAt is string => Boolean(doneAt))
    .reduce<string | null>(
      (latest, doneAt) => (!latest || Date.parse(doneAt) > Date.parse(latest) ? doneAt : latest),
      null,
    )
}

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)

export function statusReason(
  { status, causes, margin }: RotationReadiness,
  missions: Mission[],
  now: string,
  timeZone: string,
) {
  const required = missions.filter((mission) => mission.required)

  switch (status) {
    case 'ready': {
      const last = lastFinished(required)
      const steps =
        required.length === 1
          ? 'L’étape obligatoire est terminée'
          : `Les ${required.length} étapes obligatoires sont terminées`
      const when = last
        ? required.length === 1
          ? ` ${momentLabel(last, now, timeZone)}`
          : `, la dernière ${momentLabel(last, now, timeZone)}`
        : ''
      return `${steps}${when}, et aucun incident bloquant n’est ouvert.`
    }
    case 'planned':
      return margin.kind === 'known'
        ? `Chaque étape restante a un responsable qui l’a confirmée. Fin prévue ${momentLabel(margin.end, now, timeZone)}, ${formatDuration(margin.minutes)} avant l’heure limite.`
        : 'Chaque étape restante a un responsable qui l’a confirmée et un créneau.'
    case 'to_organize':
      return causes.length === 1
        ? 'Un point reste à régler pour que la préparation soit planifiée.'
        : `${causes.length} points restent à régler pour que la préparation soit planifiée.`
    case 'at_risk':
      return `L’arrivée n’est pas assurée : ${causes
        .filter(isRiskCause)
        .map((cause) => lowerFirst(cause.label))
        .join(', ')}.`
  }
}
