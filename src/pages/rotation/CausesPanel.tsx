import { CircleDashed, TriangleAlert } from 'lucide-react'
import { StatusBadge } from '../../components/StatusBadge'
import { isRiskCause } from '../../domain/readiness'
import type { RotationReadiness } from '../../domain/readiness'
import { READY_RULE, statusReason } from '../../domain/statusReason'
import type { Mission } from '../../domain/types'

interface CausesPanelProps {
  readiness: RotationReadiness
  missions: Mission[]
  now: string
  timeZone: string
}

export function CausesPanel({ readiness, missions, now, timeZone }: CausesPanelProps) {
  const { causes } = readiness

  return (
    <section
      className={`rotation__panel causes causes--${readiness.status}`}
      aria-labelledby="causes-title"
    >
      <h2 id="causes-title">
        Pourquoi ce statut
        <StatusBadge status={readiness.status} />
      </h2>
      <p className="causes__reason">{statusReason(readiness, missions, now, timeZone)}</p>
      {causes.length > 0 && (
        <ul>
          {causes.map((cause) => {
            const risky = isRiskCause(cause)
            const Icon = risky ? TriangleAlert : CircleDashed
            return (
              <li
                key={`${cause.code}-${cause.missionId ?? cause.incidentId ?? ''}`}
                className={risky ? 'causes__item causes__item--risk' : 'causes__item'}
              >
                <Icon size={16} aria-hidden="true" />
                <span>
                  {risky && <span className="visually-hidden">Risque : </span>}
                  {cause.label}
                </span>
              </li>
            )
          })}
        </ul>
      )}
      <p className="causes__rule">{READY_RULE}</p>
    </section>
  )
}
