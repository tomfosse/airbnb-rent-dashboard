import { isPaidOut, payoutOf, stayTonight } from '../../domain/airbnb'
import type { Property } from '../../domain/types'
import { formatEuros } from '../../lib/money'
import { dateInputValue, isBefore, isSameDay } from '../../lib/time'
import { rotationViews } from '../../store/selectors'
import { useRelais } from '../../store/useRelais'

const TIME_ZONE = 'Europe/Paris'

export function ControlFigures({ properties }: { properties: Property[] }) {
  const { state, currentPerson } = useRelais()
  const now = state.clock
  const managed = new Set(properties.map((property) => property.id))
  const bookings = state.bookings.filter(
    (booking) => booking.status === 'confirmed' && managed.has(booking.propertyId),
  )

  const arrivalsToday = rotationViews(state, currentPerson).filter(
    (view) =>
      !view.rotation.outcome &&
      view.arrival.status === 'confirmed' &&
      isSameDay(view.arrival.checkIn, now, TIME_ZONE),
  )
  const atRisk = arrivalsToday.filter((view) => view.readiness.status === 'at_risk').length

  const departuresToday = bookings.filter((booking) => isSameDay(booking.checkOut, now, TIME_ZONE))
  const alreadyLeft = departuresToday.filter((booking) => isBefore(booking.checkOut, now)).length

  const rotationIds = new Set(
    state.rotations
      .filter((rotation) => managed.has(rotation.propertyId))
      .map((rotation) => rotation.id),
  )
  const missionsToday = state.missions.filter(
    (mission) =>
      rotationIds.has(mission.rotationId) &&
      mission.start &&
      isSameDay(mission.start, now, TIME_ZONE),
  )
  const doneToday = missionsToday.filter((mission) => mission.status === 'done').length
  const ongoing = missionsToday.filter(
    (mission) =>
      mission.status === 'accepted' &&
      !isBefore(now, mission.start!) &&
      isBefore(now, mission.end!),
  ).length

  const occupied = properties.filter((property) => stayTonight(bookings, property, now)).length
  const occupancy = properties.length === 0 ? 0 : Math.round((occupied / properties.length) * 100)

  const month = dateInputValue(now, TIME_ZONE).slice(0, 7)
  const monthBookings = bookings.filter(
    (booking) => dateInputValue(booking.checkIn, TIME_ZONE).slice(0, 7) === month,
  )
  const payoutFor = (booking: (typeof bookings)[number]) => {
    const property = properties.find((place) => place.id === booking.propertyId)
    return property ? payoutOf(booking, property) : 0
  }
  const monthTotal = monthBookings.reduce((total, booking) => total + payoutFor(booking), 0)
  const monthName = new Intl.DateTimeFormat('fr-FR', { month: 'long', timeZone: TIME_ZONE }).format(
    new Date(now),
  )
  const upcoming = monthBookings
    .filter((booking) => !isPaidOut(booking, now))
    .reduce((total, booking) => total + payoutFor(booking), 0)
  const paid = monthTotal - upcoming
  const paidShare = monthTotal === 0 ? 0 : Math.round((paid / monthTotal) * 100)

  return (
    <dl className="control-figures">
      <div>
        <dt>Arrivées aujourd’hui</dt>
        <dd>{arrivalsToday.length}</dd>
        <dd className={atRisk > 0 ? 'control-figures__note--risk' : 'control-figures__note'}>
          {atRisk === 0 ? 'Aucune à risque' : `dont ${atRisk} à risque`}
        </dd>
      </div>
      <div>
        <dt>Départs aujourd’hui</dt>
        <dd>{departuresToday.length}</dd>
        <dd className="control-figures__note">
          {alreadyLeft === 0 ? 'Personne n’est encore parti' : `${alreadyLeft} déjà partis`}
        </dd>
      </div>
      <div>
        <dt>Interventions du jour</dt>
        <dd>
          {doneToday} sur {missionsToday.length}
        </dd>
        <dd className="control-figures__note">
          {ongoing === 0 ? 'Aucune en cours' : `${ongoing} en cours en ce moment`}
        </dd>
      </div>
      <div>
        <dt>Occupation ce soir</dt>
        <dd>{occupancy} %</dd>
        <dd className="control-figures__note">
          {occupied} annonces sur {properties.length}
        </dd>
      </div>
      <div className="control-figures__payout">
        <dt>Versements Airbnb en {monthName}</dt>
        <dd>{formatEuros(monthTotal)}</dd>
        <dd className="control-figures__split">
          <span className="control-figures__bar" aria-hidden="true">
            <span style={{ width: `${paidShare}%` }} />
          </span>
          <span>{formatEuros(paid)} déjà versés</span>
          <span>{formatEuros(upcoming)} à venir</span>
        </dd>
      </div>
    </dl>
  )
}
