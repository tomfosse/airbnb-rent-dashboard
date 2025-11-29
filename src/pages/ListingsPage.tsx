import { Link } from 'react-router-dom'
import { StatusBadge } from '../components/StatusBadge'
import { stayTonight } from '../domain/airbnb'
import type { Booking } from '../domain/types'
import { formatEuros } from '../lib/money'
import { formatDay, formatHour, isBefore, isSameDay } from '../lib/time'
import { buildRotationView, canManageProperty } from '../store/selectors'
import { useRelais } from '../store/useRelais'
import { BuildingFacade } from './listings/BuildingFacade'
import './ListingsPage.css'

function currentSituation(stay: Booking | undefined, now: string, timeZone: string) {
  if (!stay) return { label: 'Libre', detail: null }
  if (isSameDay(stay.checkOut, now, timeZone)) {
    return { label: `Départ à ${formatHour(stay.checkOut, timeZone)}`, detail: stay.guestName }
  }
  return {
    label: `Occupé jusqu’au ${formatDay(stay.checkOut, timeZone)}`,
    detail: stay.guestName,
  }
}

export function ListingsPage() {
  const { state, currentPerson } = useRelais()
  const now = state.clock
  const properties = state.properties.filter((property) =>
    canManageProperty(currentPerson, property.id),
  )
  const confirmed = state.bookings.filter((booking) => booking.status === 'confirmed')
  const occupiedTonight = properties.filter((property) =>
    stayTonight(confirmed, property, now),
  ).length

  const rows = properties
    .map((property) => {
      const stays = confirmed
        .filter((booking) => booking.propertyId === property.id)
        .toSorted((a, b) => Date.parse(a.checkIn) - Date.parse(b.checkIn))
      const current = stays.find(
        (booking) => !isBefore(now, booking.checkIn) && isBefore(now, booking.checkOut),
      )
      const next = stays.find((booking) => isBefore(now, booking.checkIn))
      const rotation = next
        ? state.rotations.find((turnover) => turnover.arrivalId === next.id && !turnover.outcome)
        : undefined
      const view = rotation ? buildRotationView(state, rotation) : null
      return { property, current, next, view }
    })
    .toSorted(
      (a, b) =>
        (a.next ? Date.parse(a.next.checkIn) : Infinity) -
        (b.next ? Date.parse(b.next.checkIn) : Infinity),
    )

  return (
    <section className="listings-page">
      <header className="listings-page__header">
        <h1>Annonces</h1>
        <p>
          {properties.length} annonces Airbnb, {occupiedTonight} occupées ce soir
        </p>
      </header>
      <ul className="listings-page__list">
        {rows.map(({ property, current, next, view }) => {
          const timeZone = property.timeZone
          const situation = currentSituation(current, now, timeZone)
          return (
            <li key={property.id} className="listing">
              <div className="listing__picture">
                <BuildingFacade facade={property.facade} />
              </div>
              <div className="listing__identity">
                <h2>{property.name}</h2>
                <p className="listing__address">{property.address}</p>
                <p className="listing__meta">
                  Annonce {property.airbnbListingId}, {formatEuros(property.nightlyRate)} la nuit
                </p>
              </div>
              <dl className="listing__facts">
                <div>
                  <dt>En ce moment</dt>
                  <dd>{situation.label}</dd>
                  {situation.detail && <dd className="listing__meta">{situation.detail}</dd>}
                </div>
                <div>
                  <dt>Prochaine arrivée</dt>
                  {next ? (
                    <>
                      <dd>
                        {formatDay(next.checkIn, timeZone)} à {formatHour(next.checkIn, timeZone)}
                      </dd>
                      <dd className="listing__meta">
                        {next.guestName}, {next.airbnbCode}
                      </dd>
                    </>
                  ) : (
                    <dd className="listing__meta">Aucune réservation</dd>
                  )}
                </div>
              </dl>
              <div className="listing__status">
                {view ? (
                  <>
                    <StatusBadge status={view.readiness.status} />
                    <Link to={`/rotations/${view.rotation.id}`}>Voir la rotation</Link>
                  </>
                ) : (
                  <span className="listing__meta">Rien à préparer</span>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
