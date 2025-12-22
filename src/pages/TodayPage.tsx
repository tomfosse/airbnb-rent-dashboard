import { CalendarX2, SearchX } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { NoListings } from '../components/NoListings'
import { readinessLabels } from '../domain/readiness'
import type { Readiness } from '../domain/readiness'
import {
  canManageProperty,
  compareArrivals,
  missionsToReview,
  upcomingArrivals,
  upcomingDepartures,
  urgentAlerts,
} from '../store/selectors'
import { useRelais } from '../store/useRelais'
import { AirbnbFeed } from './control/AirbnbFeed'
import { PayoutCard } from './control/PayoutCard'
import { SyncStatus } from './control/SyncStatus'
import { TeamDayBoard } from './control/TeamDayBoard'
import { ArrivalCard } from './today/ArrivalCard'
import { DepartureList } from './today/DepartureList'
import { MyDayMissions } from './today/MyDayMissions'
import { ReviewList } from './today/ReviewList'
import { TodayFilters } from './today/TodayFilters'
import { UrgentList } from './today/UrgentList'
import type { ArrivalFilters } from './today/TodayFilters'
import './control/control.css'
import './TodayPage.css'

const isReadiness = (value: string | null): value is Readiness =>
  value !== null && value in readinessLabels

function filtersToParams(filters: ArrivalFilters) {
  const params = new URLSearchParams()
  if (filters.propertyId !== 'all') params.set('logement', filters.propertyId)
  if (filters.status !== 'all') params.set('statut', filters.status)
  return params
}

export function TodayPage() {
  const { state, currentPerson } = useRelais()
  const [searchParams, setSearchParams] = useSearchParams()
  const statusParam = searchParams.get('statut')
  const filters: ArrivalFilters = {
    propertyId: searchParams.get('logement') ?? 'all',
    status: isReadiness(statusParam) ? statusParam : 'all',
  }
  const setFilters = (next: ArrivalFilters) =>
    setSearchParams(filtersToParams(next), { replace: true })

  const properties = state.properties.filter((property) =>
    canManageProperty(currentPerson, property.id),
  )
  const arrivals = upcomingArrivals(state, currentPerson).sort(compareArrivals)
  const departures = upcomingDepartures(state, currentPerson)
  const toReview = missionsToReview(state, currentPerson)
  const alerts = urgentAlerts(state, currentPerson)

  const visibleArrivals = arrivals.filter(
    (view) =>
      (filters.propertyId === 'all' || view.property.id === filters.propertyId) &&
      (filters.status === 'all' || view.readiness.status === filters.status),
  )

  if (properties.length === 0) {
    return (
      <section className="today">
        <h1>Tableau de bord</h1>
        <NoListings />
      </section>
    )
  }

  return (
    <section className="today">
      <header className="today__header">
        <h1 className="visually-hidden">Tableau de bord</h1>
        <SyncStatus />
      </header>
      <UrgentList alerts={alerts} now={state.clock} />
      <ReviewList reviews={toReview} people={state.people} />
      <div className="today__top">
        <AirbnbFeed properties={properties} />
        <PayoutCard properties={properties} />
      </div>
      <TeamDayBoard properties={properties} />
      <div className="today__layout">
        <section aria-labelledby="arrivals-title">
          <div className="today__section-head">
            <h2 id="arrivals-title">Arrivées des prochaines 24 heures</h2>
            <TodayFilters properties={properties} filters={filters} onChange={setFilters} />
          </div>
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
                <button
                  type="button"
                  onClick={() => setFilters({ propertyId: 'all', status: 'all' })}
                >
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
        <div className="today__aside">
          <MyDayMissions />
          <DepartureList departures={departures} />
        </div>
      </div>
    </section>
  )
}
