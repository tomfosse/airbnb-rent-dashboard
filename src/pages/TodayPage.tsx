import { useRelais } from '../store/useRelais'
import { formatDay } from '../lib/time'

export function TodayPage() {
  const { state } = useRelais()

  return (
    <section>
      <p>{formatDay(state.clock, 'Europe/Paris')}</p>
      <h1>Aujourd’hui</h1>
    </section>
  )
}
