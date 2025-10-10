import { CircleCheck, CircleDashed, TriangleAlert } from 'lucide-react'
import { isRiskCause } from '../../domain/readiness'
import type { Cause } from '../../domain/readiness'

export function CausesPanel({ causes }: { causes: Cause[] }) {
  if (causes.length === 0) {
    return (
      <section className="rotation__panel causes causes--clear" aria-label="Points à traiter">
        <CircleCheck size={18} aria-hidden="true" />
        Rien ne bloque cette arrivée.
      </section>
    )
  }

  return (
    <section className="rotation__panel causes" aria-labelledby="causes-title">
      <h2 id="causes-title">Points à traiter</h2>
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
    </section>
  )
}
