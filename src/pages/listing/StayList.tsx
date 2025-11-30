import { Link } from 'react-router-dom'
import { StatusBadge } from '../../components/StatusBadge'
import { isPaidOut, nightsOf, payoutOf } from '../../domain/airbnb'
import type { Booking, Property } from '../../domain/types'
import { formatEuros } from '../../lib/money'
import { formatDay, formatHour, isBefore } from '../../lib/time'
import { buildRotationView } from '../../store/selectors'
import { useRelais } from '../../store/useRelais'

interface StayListProps {
  property: Property
  stays: Booking[]
  sentBookingIds: Set<string | null>
}

export function StayList({ property, stays, sentBookingIds }: StayListProps) {
  const { state } = useRelais()
  const now = state.clock
  const timeZone = property.timeZone
  const when = (iso: string) => `${formatDay(iso, timeZone)}, ${formatHour(iso, timeZone)}`
  const upcoming = stays.filter((stay) => isBefore(now, stay.checkOut))
  const past = stays.filter((stay) => !isBefore(now, stay.checkOut)).toReversed()

  const preparationOf = (stay: Booking) => {
    if (stay.status === 'cancelled') return <span className="stays__tag">Annulée</span>
    const rotation = state.rotations.find((turnover) => turnover.arrivalId === stay.id)
    if (!rotation) {
      return (
        <span className="stays__muted">
          {isBefore(now, stay.checkIn) ? 'Pas encore créée' : 'Séjour en cours'}
        </span>
      )
    }
    if (rotation.outcome) {
      const { delayMinutes, cause } = rotation.outcome
      return delayMinutes === 0 ? (
        <span className="stays__on-time">Prête à l’heure</span>
      ) : (
        <span className="stays__late" title={cause ?? undefined}>
          {delayMinutes} min de retard
        </span>
      )
    }
    const view = buildRotationView(state, rotation)
    if (!view) return null
    if (!isBefore(now, stay.checkIn)) return <span className="stays__muted">Séjour en cours</span>
    return (
      <Link to={`/rotations/${rotation.id}`} className="stays__status">
        <StatusBadge status={view.readiness.status} />
      </Link>
    )
  }

  const rows = (list: Booking[]) =>
    list.map((stay) => {
      const cancelled = stay.status === 'cancelled'
      return (
        <tr key={stay.id} className={cancelled ? 'stays__row--cancelled' : undefined}>
          <th scope="row">
            {stay.guestName}
            <small>{stay.airbnbCode}</small>
          </th>
          <td data-label="Arrivée">{when(stay.checkIn)}</td>
          <td data-label="Départ">{when(stay.checkOut)}</td>
          <td className="tabular" data-label="Nuits">
            {nightsOf(stay, timeZone)}
          </td>
          <td className="tabular" data-label="Voyageurs">
            {stay.guests}
          </td>
          <td className="tabular" data-label="Versement">
            {cancelled ? (
              <span className="stays__muted">Aucun</span>
            ) : (
              <>
                {formatEuros(payoutOf(stay, property))}
                {(sentBookingIds.has(stay.id) || isPaidOut(stay, now)) && <small>versé</small>}
              </>
            )}
          </td>
          <td data-label="Préparation">{preparationOf(stay)}</td>
        </tr>
      )
    })

  const group = (label: string, list: Booking[], empty: string) => (
    <tbody>
      <tr className="stays__group">
        <th colSpan={7} scope="rowgroup">
          {label}
        </th>
      </tr>
      {list.length === 0 ? (
        <tr>
          <td colSpan={7} className="stays__muted">
            {empty}
          </td>
        </tr>
      ) : (
        rows(list)
      )}
    </tbody>
  )

  return (
    <section className="listing-panel" aria-labelledby="stays-title">
      <h2 id="stays-title">Séjours</h2>
      <div className="stays__scroll">
        <table className="stays">
          <thead>
            <tr>
              <th scope="col">Voyageur</th>
              <th scope="col">Arrivée</th>
              <th scope="col">Départ</th>
              <th scope="col">Nuits</th>
              <th scope="col">Voyageurs</th>
              <th scope="col">Versement</th>
              <th scope="col">Préparation</th>
            </tr>
          </thead>
          {group('À venir et en cours', upcoming, 'Aucune réservation à venir.')}
          {past.length > 0 && group('Terminés', past, '')}
        </table>
      </div>
    </section>
  )
}
