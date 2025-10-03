import { StatusBadge } from '../components/StatusBadge'
import { formatDay } from '../lib/time'
import { useRelais } from '../store/useRelais'

export function TodayPage() {
  const { state } = useRelais()

  return (
    <section>
      <p>{formatDay(state.clock, 'Europe/Paris')}</p>
      <h1>Aujourd’hui</h1>
      <p>
        <StatusBadge status="at_risk" /> <StatusBadge status="to_organize" />{' '}
        <StatusBadge status="planned" /> <StatusBadge status="ready" />
      </p>
    </section>
  )
}
