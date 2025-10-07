import { formatDay } from '../lib/time'
import { compareArrivals, upcomingArrivals } from '../store/selectors'
import { useRelais } from '../store/useRelais'
import { ArrivalCard } from './today/ArrivalCard'
import './TodayPage.css'

export function TodayPage() {
  const { state, currentPerson } = useRelais()
  const arrivals = upcomingArrivals(state, currentPerson).sort(compareArrivals)

  return (
    <section>
      <header className="today__header">
        <div>
          <p className="today__date">{formatDay(state.clock, 'Europe/Paris')}</p>
          <h1>Aujourd’hui</h1>
        </div>
      </header>
      <ul className="today__list">
        {arrivals.map((view) => (
          <li key={view.rotation.id}>
            <ArrivalCard view={view} />
          </li>
        ))}
      </ul>
    </section>
  )
}
