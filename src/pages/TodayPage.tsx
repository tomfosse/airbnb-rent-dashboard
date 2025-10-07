import { formatDay } from '../lib/time'
import { compareArrivals, upcomingArrivals, upcomingDepartures } from '../store/selectors'
import { useRelais } from '../store/useRelais'
import { ArrivalCard } from './today/ArrivalCard'
import { DepartureList } from './today/DepartureList'
import './TodayPage.css'

export function TodayPage() {
  const { state, currentPerson } = useRelais()
  const arrivals = upcomingArrivals(state, currentPerson).sort(compareArrivals)
  const departures = upcomingDepartures(state, currentPerson)

  return (
    <section>
      <header className="today__header">
        <div>
          <p className="today__date">{formatDay(state.clock, 'Europe/Paris')}</p>
          <h1>Aujourd’hui</h1>
        </div>
      </header>
      <div className="today__layout">
        <section aria-labelledby="arrivals-title">
          <h2 id="arrivals-title" className="today__section-title">
            Arrivées des prochaines 24 heures
          </h2>
          <ul className="today__list">
            {arrivals.map((view) => (
              <li key={view.rotation.id}>
                <ArrivalCard view={view} />
              </li>
            ))}
          </ul>
        </section>
        <DepartureList departures={departures} />
      </div>
    </section>
  )
}
