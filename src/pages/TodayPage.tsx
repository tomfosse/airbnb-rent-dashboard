import { StatusBadge } from '../components/StatusBadge'
import { formatDay, formatHour } from '../lib/time'
import { upcomingArrivals } from '../store/selectors'
import { useRelais } from '../store/useRelais'

export function TodayPage() {
  const { state, currentPerson } = useRelais()
  const arrivals = upcomingArrivals(state, currentPerson)

  return (
    <section>
      <p>{formatDay(state.clock, 'Europe/Paris')}</p>
      <h1>Aujourd’hui</h1>
      <ul>
        {arrivals.map(({ rotation, property, arrival, readiness }) => (
          <li key={rotation.id}>
            {formatHour(arrival.checkIn, property.timeZone)} · {property.name}{' '}
            <StatusBadge status={readiness.status} /> {readiness.causes[0]?.label}
          </li>
        ))}
      </ul>
    </section>
  )
}
