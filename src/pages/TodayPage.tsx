import { useState } from 'react'
import { formatDay } from '../lib/time'
import {
  canManageProperty,
  compareArrivals,
  upcomingArrivals,
  upcomingDepartures,
} from '../store/selectors'
import { useRelais } from '../store/useRelais'
import { ArrivalCard } from './today/ArrivalCard'
import { DepartureList } from './today/DepartureList'
import { TodayFilters } from './today/TodayFilters'
import type { ArrivalFilters } from './today/TodayFilters'
import './TodayPage.css'

export function TodayPage() {
  const { state, currentPerson } = useRelais()
  const [filters, setFilters] = useState<ArrivalFilters>({ propertyId: 'all', status: 'all' })

  const properties = state.properties.filter((property) =>
    canManageProperty(currentPerson, property.id),
  )
  const arrivals = upcomingArrivals(state, currentPerson).sort(compareArrivals)
  const departures = upcomingDepartures(state, currentPerson)
  const atRiskCount = arrivals.filter((view) => view.readiness.status === 'at_risk').length

  const visibleArrivals = arrivals.filter(
    (view) =>
      (filters.propertyId === 'all' || view.property.id === filters.propertyId) &&
      (filters.status === 'all' || view.readiness.status === filters.status),
  )

  return (
    <section>
      <header className="today__header">
        <div>
          <p className="today__date">{formatDay(state.clock, 'Europe/Paris')}</p>
          <h1>Aujourd’hui</h1>
          <p className="today__summary">
            {arrivals.length} arrivée(s) · <strong>{atRiskCount} à risque</strong>
          </p>
        </div>
        <TodayFilters properties={properties} filters={filters} onChange={setFilters} />
      </header>
      <div className="today__layout">
        <section aria-labelledby="arrivals-title">
          <h2 id="arrivals-title" className="today__section-title">
            Arrivées des prochaines 24 heures
          </h2>
          <ul className="today__list">
            {visibleArrivals.map((view) => (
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
