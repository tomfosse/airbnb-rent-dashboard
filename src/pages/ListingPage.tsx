import { ArrowLeft, BedDouble, Ruler, SearchX, Users } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { bookedNights } from '../domain/airbnb'
import { monthNights, monthRevenue, punctuality } from '../domain/listing'
import { formatEuros } from '../lib/money'
import { canManageProperty } from '../store/selectors'
import { useRelais } from '../store/useRelais'
import { ArrivalInfo } from './listing/ArrivalInfo'
import { ListingActivity } from './listing/ListingActivity'
import { PreparationTeam } from './listing/PreparationTeam'
import { currentStay, situationOf } from './listing/situation'
import { StayList } from './listing/StayList'
import { WeekStays } from './listing/WeekStays'
import './ListingPage.css'

const WEEK = 7

function ofMonth(monthName: string) {
  return /^[aeiou]/.test(monthName) ? `d’${monthName}` : `de ${monthName}`
}

function roomsLabel(bedrooms: number) {
  if (bedrooms === 0) return 'Studio'
  return `${bedrooms} ${bedrooms === 1 ? 'chambre' : 'chambres'}`
}

export function ListingPage() {
  const { propertyId } = useParams()
  const { state, currentPerson } = useRelais()
  const property = state.properties.find((place) => place.id === propertyId)

  if (!property || !canManageProperty(currentPerson, property.id)) {
    return (
      <EmptyState
        icon={<SearchX size={22} />}
        title="Annonce introuvable"
        action={<Link to="/annonces">Revenir aux annonces</Link>}
      >
        Cette annonce n’existe pas ou ne fait pas partie de vos logements.
      </EmptyState>
    )
  }

  const now = state.clock
  const timeZone = property.timeZone
  const stays = state.bookings
    .filter((booking) => booking.propertyId === property.id)
    .toSorted((a, b) => Date.parse(a.checkIn) - Date.parse(b.checkIn))
  const confirmed = stays.filter((booking) => booking.status === 'confirmed')
  const situation = situationOf(currentStay(stays, now), now, timeZone)
  const week = bookedNights(confirmed, property, now, WEEK).filter(Boolean).length
  const month = monthNights(confirmed, property, now)
  const sentBookingIds = new Set(
    state.airbnb.events
      .filter((event) => event.kind === 'payout_sent')
      .map((event) => event.bookingId),
  )
  const revenue = monthRevenue(confirmed, property, now, sentBookingIds)
  const rotations = state.rotations.filter((rotation) => rotation.propertyId === property.id)
  const record = punctuality(rotations)
  const monthName = new Intl.DateTimeFormat('fr-FR', { month: 'long', timeZone }).format(
    new Date(now),
  )

  return (
    <article className="listing-page">
      <Link to="/annonces" className="listing-page__back">
        <ArrowLeft size={16} aria-hidden="true" />
        Annonces
      </Link>

      <header className="listing-page__hero">
        <img
          className="listing-page__photo"
          src={`/listings/${property.id}.jpg`}
          alt=""
          width={800}
          height={800}
        />
        <div className="listing-page__intro">
          <p className="listing-page__address">{property.address}</p>
          <h1>{property.name}</h1>
          <ul className="listing-page__features">
            <li>
              <Users size={16} aria-hidden="true" />
              {property.capacity} voyageurs
            </li>
            <li>
              <BedDouble size={16} aria-hidden="true" />
              {roomsLabel(property.bedrooms)}
            </li>
            <li>
              <Ruler size={16} aria-hidden="true" />
              {property.surface} m²
            </li>
          </ul>
          <p className={`listing-page__now listing-page__now--${situation.kind}`}>
            <span>{situation.label}</span>
            {situation.detail && <small>{situation.detail}</small>}
          </p>
          <p className="listing-page__meta">
            Annonce Airbnb {property.airbnbListingId}, {formatEuros(property.nightlyRate)} la nuit
          </p>
        </div>
        <dl className="listing-page__figures">
          <div>
            <dt>Sept prochaines nuits</dt>
            <dd>
              {Math.round((week / WEEK) * 100)} %
              <small>
                {week} {week === 1 ? 'nuit réservée' : 'nuits réservées'}
              </small>
            </dd>
          </div>
          <div>
            <dt>Occupation en {monthName}</dt>
            <dd>
              {Math.round((month.booked / month.length) * 100)} %
              <small>
                {month.booked} nuits sur {month.length}
              </small>
            </dd>
          </div>
          <div>
            <dt>Versements {ofMonth(monthName)}</dt>
            <dd>
              {formatEuros(revenue.expected)}
              <small>dont {formatEuros(revenue.paid)} déjà versés</small>
            </dd>
          </div>
          <div>
            <dt>Préparations à l’heure</dt>
            <dd>
              {record.total === 0 ? 'Aucune' : `${record.onTime} sur ${record.total}`}
              <small>
                {record.total === 0
                  ? 'pas encore de préparation terminée'
                  : record.averageDelay === 0
                    ? 'aucun retard'
                    : `${record.averageDelay} min de retard en moyenne`}
              </small>
            </dd>
          </div>
        </dl>
      </header>

      <div className="listing-page__layout">
        <div className="listing-page__main">
          <WeekStays property={property} stays={confirmed} now={now} />
          <StayList property={property} stays={stays} sentBookingIds={sentBookingIds} />
        </div>
        <aside className="listing-page__aside" aria-label="Informations pratiques">
          <ArrivalInfo property={property} />
          <PreparationTeam property={property} />
          <ListingActivity property={property} />
        </aside>
      </div>
    </article>
  )
}
