import { Link } from 'react-router-dom'
import { NoListings } from '../components/NoListings'
import { StatusBadge } from '../components/StatusBadge'
import { bookedNights } from '../domain/airbnb'
import { formatEuros } from '../lib/money'
import { addMinutes, formatDay, formatHour, isBefore } from '../lib/time'
import { buildRotationView, canManageProperty } from '../store/selectors'
import { useRelais } from '../store/useRelais'
import { currentStay, situationOf } from './listing/situation'
import './ListingsPage.css'

const WEEK = 7
const DAY_MINUTES = 24 * 60

function occupancyLevel(nights: number) {
  if (nights >= 5) return 'high'
  if (nights >= 3) return 'medium'
  return 'low'
}

export function ListingsPage() {
  const { state, currentPerson } = useRelais()
  const now = state.clock
  const properties = state.properties.filter((property) =>
    canManageProperty(currentPerson, property.id),
  )
  const confirmed = state.bookings.filter((booking) => booking.status === 'confirmed')
  const days = Array.from({ length: WEEK }, (_, index) => addMinutes(now, index * DAY_MINUTES))

  const rows = properties
    .map((property) => {
      const stays = confirmed
        .filter((booking) => booking.propertyId === property.id)
        .toSorted((a, b) => Date.parse(a.checkIn) - Date.parse(b.checkIn))
      const current = currentStay(stays, now)
      const next = stays.find((booking) => isBefore(now, booking.checkIn))
      const rotation = next
        ? state.rotations.find((turnover) => turnover.arrivalId === next.id && !turnover.outcome)
        : undefined
      const view = rotation ? buildRotationView(state, rotation) : null
      const week = bookedNights(confirmed, property, now, WEEK)
      return { property, current, next, view, week, nights: week.filter(Boolean).length }
    })
    .toSorted(
      (a, b) =>
        b.nights - a.nights ||
        (a.next ? Date.parse(a.next.checkIn) : Infinity) -
          (b.next ? Date.parse(b.next.checkIn) : Infinity),
    )

  if (rows.length === 0) {
    return (
      <section className="listings-page">
        <h1>Annonces</h1>
        <NoListings />
      </section>
    )
  }

  return (
    <section className="listings-page">
      <header className="listings-page__header">
        <h1>Annonces</h1>
        <p>Triées par occupation sur les sept prochaines nuits</p>
      </header>
      <ul className="listings-page__list">
        {rows.map(({ property, current, next, view, week, nights }) => {
          const timeZone = property.timeZone
          const situation = situationOf(current, now, timeZone)
          const level = occupancyLevel(nights)
          return (
            <li key={property.id} className="listing">
              <div className="listing__picture">
                <img
                  src={`/listings/${property.id}.jpg`}
                  alt=""
                  width={800}
                  height={800}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="listing__body">
                <div className="listing__heading">
                  <div>
                    <h2>
                      <Link to={`/annonces/${property.id}`} className="listing__name">
                        {property.name}
                      </Link>
                    </h2>
                    <p className="listing__address">{property.address}</p>
                  </div>
                  <p className={`listing__occupancy listing__occupancy--${level}`}>
                    {Math.round((nights / WEEK) * 100)} %
                    <small>
                      {nights} {nights === 1 ? 'nuit' : 'nuits'} sur 7
                    </small>
                  </p>
                </div>

                <ol className="listing__week" aria-label="Nuits réservées cette semaine">
                  {week.map((booked, index) => (
                    <li
                      key={days[index]}
                      className={
                        booked ? 'listing__night listing__night--booked' : 'listing__night'
                      }
                    >
                      <span>
                        {new Intl.DateTimeFormat('fr-FR', { weekday: 'short', timeZone })
                          .format(new Date(days[index]))
                          .replace('.', '')}
                      </span>
                      <span className="visually-hidden">{booked ? ', réservée' : ', libre'}</span>
                    </li>
                  ))}
                </ol>

                <dl className="listing__facts">
                  <div className={`listing__fact listing__fact--${situation.kind}`}>
                    <dt>En ce moment</dt>
                    <dd>{situation.label}</dd>
                    {situation.detail && <dd className="listing__meta">{situation.detail}</dd>}
                  </div>
                  <div className="listing__fact">
                    <dt>Prochaine arrivée</dt>
                    {next ? (
                      <>
                        <dd>
                          {formatDay(next.checkIn, timeZone)} à {formatHour(next.checkIn, timeZone)}
                        </dd>
                        <dd className="listing__meta">{next.guestName}</dd>
                      </>
                    ) : (
                      <dd className="listing__meta">Aucune réservation</dd>
                    )}
                  </div>
                  <div className="listing__fact">
                    <dt>Préparation</dt>
                    {view ? (
                      <dd>
                        <Link to={`/rotations/${view.rotation.id}`} className="listing__status">
                          <StatusBadge status={view.readiness.status} />
                        </Link>
                      </dd>
                    ) : (
                      <dd className="listing__meta">Rien à préparer</dd>
                    )}
                  </div>
                </dl>

                <p className="listing__meta">
                  Annonce {property.airbnbListingId}, {formatEuros(property.nightlyRate)} la nuit
                </p>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
