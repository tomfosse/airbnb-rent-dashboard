import { CircleCheck, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatDay, formatHour, isSameDay } from '../../lib/time'
import type { AlertCode, UrgentAlert } from '../../store/selectors'

const actions: Record<AlertCode, string> = {
  blocking_incident: 'Ouvrir l’incident',
  overdue: 'Revoir les étapes',
  late_finish: 'Revoir les créneaux',
  unassigned: 'Attribuer',
  no_slot: 'Choisir un créneau',
  low_margin: 'Voir la fiche',
}

const riskCodes = new Set<AlertCode>(['blocking_incident', 'overdue', 'late_finish'])

function actionPath({ code, view, missionId, incidentId }: UrgentAlert) {
  const sheet = `/rotations/${view.rotation.id}`
  if (code === 'blocking_incident' && incidentId) return `${sheet}#${incidentId}`
  if ((code === 'unassigned' || code === 'no_slot') && missionId) {
    return `${sheet}?attribuer=${missionId}`
  }
  if (code === 'overdue' || code === 'late_finish') return `${sheet}#etapes`
  return sheet
}

interface UrgentListProps {
  alerts: UrgentAlert[]
  now: string
}

export function UrgentList({ alerts, now }: UrgentListProps) {
  if (alerts.length === 0) {
    return (
      <p className="urgent urgent--clear">
        <CircleCheck size={18} aria-hidden="true" />
        Aucune urgence sur les arrivées des prochaines 24 heures.
      </p>
    )
  }

  return (
    <section className="urgent" aria-labelledby="urgent-title">
      <h2 id="urgent-title">
        <TriangleAlert size={18} aria-hidden="true" />À traiter maintenant
        <span className="urgent__count">{alerts.length}</span>
      </h2>
      <ul>
        {alerts.map((alert) => {
          const { property, readiness } = alert.view
          const timeZone = property.timeZone
          const risky = riskCodes.has(alert.code)
          return (
            <li
              key={alert.key}
              className={risky ? 'urgent__item urgent__item--risk' : 'urgent__item'}
            >
              <p className="urgent__deadline">
                <span>Prêt avant</span>
                <strong className="tabular">{formatHour(readiness.deadline, timeZone)}</strong>
                {!isSameDay(readiness.deadline, now, timeZone) && (
                  <span>{formatDay(readiness.deadline, timeZone)}</span>
                )}
              </p>
              <p className="urgent__what">
                <strong>{property.name}</strong>
                <span>{alert.label}</span>
                {alert.detail && <small>{alert.detail}</small>}
              </p>
              <Link className="button urgent__action" to={actionPath(alert)}>
                {actions[alert.code]}
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
