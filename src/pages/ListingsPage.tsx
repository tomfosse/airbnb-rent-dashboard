import { Link } from 'react-router-dom'
import { StatusBadge } from '../components/StatusBadge'
import { bookedNights, stayTonight } from '../domain/airbnb'
import type { Booking } from '../domain/types'
import { formatEuros } from '../lib/money'
import { addMinutes, formatDay, formatHour, isBefore, isSameDay } from '../lib/time'
import { buildRotationView, canManageProperty } from '../store/selectors'
import { useRelais } from '../store/useRelais'
import { BuildingFacade } from './listings/BuildingFacade'
import './ListingsPage.css'

const WEEK = 7
const DAY_MINUTES = 24 * 60

type Situation = 'occupied' | 'leaving' | 'free'

function situationOf(stay: Booking | undefined, now: string, timeZone: string) {
  if (!stay) return { kind: 'free' as Situation, label: 'Libre', detail: null }
  if (isSameDay(stay.checkOut, now, timeZone)) {
    return {
      kind: 'leaving' as Situation,
      label: `Départ à ${formatHour(stay.checkOut, timeZone)}`,
      detail: stay.guestName,
    }
  }
  return {
    kind: 'occupied' as Situation,
    label: `Occupé jusqu’au ${formatDay(stay.checkOut, timeZone)}`,
    detail: stay.guestName,
  }
}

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
      const current = stays.find(
        (booking) => !isBefore(now, booking.checkIn) && isBefore(now, booking.checkOut),
      )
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

  const occupiedTonight = properties.filter((property) =>
    stayTonight(confirmed, property, now),
  ).length
  const totalNights = rows.reduce((sum, row) => sum + row.nights, 0)
  const weekOccupancy =
    properties.length === 0 ? 0 : Math.round((totalNights / (properties.length * WEEK)) * 100)

  return (
    <section className="listings-page">
      <header className="listings-page__header">
        <div>
          <h1>Annonces</h1>
          <p>Triées par occupation sur les sept prochaines nuits</p>
        </div>
        <dl className="listings-page__totals">
          <div>
            <dt>Annonces</dt>
            <dd>{properties.length}</dd>
          </div>
          <div>
            <dt>Occupées ce soir</dt>
            <dd>{occupiedTonight}</dd>
          </div>
          <div>
            <dt>Occupation sur 7 nuits</dt>
            <dd>{weekOccupancy} %</dd>
          </div>
        </dl>
      </header>
      <ul className="listings-page__list">
        {rows.map(({ property, current, next, view, week, nights }) => {
          const timeZone = property.timeZone
          const situation = situationOf(current, now, timeZone)
          const level = occupancyLevel(nights)
          return (
            <li key={property.id} className="listing">
              <div className="listing__picture">
                <BuildingFacade facade={property.facade} />
              </div>
              <div className="listing__body">
                <div className="listing__heading">
                  <div>
                    <h2>{property.name}</h2>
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
