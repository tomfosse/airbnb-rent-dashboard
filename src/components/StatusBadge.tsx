import { CalendarCheck, CircleCheck, CircleDashed, TriangleAlert } from 'lucide-react'
import { readinessLabels } from '../domain/readiness'
import type { Readiness } from '../domain/readiness'
import './StatusBadge.css'

const icons = {
  ready: CircleCheck,
  at_risk: TriangleAlert,
  to_organize: CircleDashed,
  planned: CalendarCheck,
}

export function StatusBadge({ status }: { status: Readiness }) {
  const Icon = icons[status]

  return (
    <span className={`status-badge status-badge--${status}`}>
      <Icon size={15} strokeWidth={2.25} aria-hidden="true" />
      {readinessLabels[status]}
    </span>
  )
}
