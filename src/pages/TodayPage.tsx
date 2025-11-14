import { CalendarX2, SearchX } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '../components/EmptyState'
import { formatDay } from '../lib/time'
import {
  canManageProperty,
  compareArrivals,
  missionsToReview,
  upcomingArrivals,
  upcomingDepartures,
} from '../store/selectors'
import { useRelais } from '../store/useRelais'
import { ArrivalCard } from './today/ArrivalCard'
import { DepartureList } from './today/DepartureList'
import { ReviewList } from './today/ReviewList'
import { TodayFilters } from './today/TodayFilters'
import type { ArrivalFilters } from './today/TodayFilters'
import './TodayPage.css'

const defaultFilters: ArrivalFilters = { propertyId: 'all', status: 'all' }

export function TodayPage() {
  const { state, currentPerson } = useRelais()
  const [filters, setFilters] = useState(defaultFilters)

  const properties = state.properties.filter((property) =>
    canManageProperty(currentPerson, property.id),
  )
  const arrivals = upcomingArrivals(state, currentPerson).sort(compareArrivals)
  const departures = upcomingDepartures(state, currentPerson)
  const toReview = missionsToReview(state, currentPerson)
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
          <h1>Aujourd’hui</h1>
          <p className="today__summary">
            {formatDay(state.clock, 'Europe/Paris')},{' '}
            {arrivals.length === 1 ? 'une arrivée' : `${arrivals.length} arrivées`}
            {atRiskCount > 0 && (
              <>
                {' '}
                dont <strong>{atRiskCount} à risque</strong>
              </>
            )}
          </p>
        </div>
        <TodayFilters properties={properties} filters={filters} onChange={setFilters} />
      </header>
      <ReviewList reviews={toReview} people={state.people} />
      <div className="today__layout">
        <section aria-labelledby="arrivals-title">
          <h2 id="arrivals-title" className="today__section-title">
            Arrivées des prochaines 24 heures
          </h2>
          {arrivals.length === 0 ? (
            <EmptyState icon={<CalendarX2 size={22} />} title="Aucune arrivée prévue">
              Aucun voyageur n’arrive dans les prochaines 24 heures. Le planning reste consultable
              pour anticiper les jours suivants.
            </EmptyState>
          ) : visibleArrivals.length === 0 ? (
            <EmptyState
              icon={<SearchX size={22} />}
              title="Aucune arrivée ne correspond aux filtres"
              action={
                <button type="button" onClick={() => setFilters(defaultFilters)}>
                  Effacer les filtres
                </button>
              }
            />
          ) : (
            <ul className="today__list">
              {visibleArrivals.map((view) => (
                <li key={view.rotation.id}>
                  <ArrivalCard view={view} now={state.clock} />
                </li>
              ))}
            </ul>
          )}
        </section>
        <DepartureList departures={departures} />
      </div>
    </section>
  )
}
