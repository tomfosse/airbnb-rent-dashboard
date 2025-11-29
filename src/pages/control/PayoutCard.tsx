import { isPaidOut, payoutOf } from '../../domain/airbnb'
import type { Property } from '../../domain/types'
import { formatEuros } from '../../lib/money'
import { addMinutes, dateInputValue, formatDay } from '../../lib/time'
import { useRelais } from '../../store/useRelais'

const TIME_ZONE = 'Europe/Paris'
const PAYOUT_DELAY_MINUTES = 24 * 60

export function PayoutCard({ properties }: { properties: Property[] }) {
  const { state } = useRelais()
  const now = state.clock
  const month = dateInputValue(now, TIME_ZONE).slice(0, 7)
  const monthName = new Intl.DateTimeFormat('fr-FR', { month: 'long', timeZone: TIME_ZONE }).format(
    new Date(now),
  )

  const sentBookingIds = new Set(
    state.airbnb.events
      .filter((event) => event.kind === 'payout_sent')
      .map((event) => event.bookingId),
  )

  const payouts = state.bookings
    .flatMap((booking) => {
      const property = properties.find((place) => place.id === booking.propertyId)
      if (
        !property ||
        booking.status !== 'confirmed' ||
        dateInputValue(booking.checkIn, TIME_ZONE).slice(0, 7) !== month
      ) {
        return []
      }
      return [
        {
          property,
          amount: payoutOf(booking, property),
          paid: sentBookingIds.has(booking.id) || isPaidOut(booking, now),
          sentAt: addMinutes(booking.checkIn, PAYOUT_DELAY_MINUTES),
        },
      ]
    })
    .toSorted((a, b) => Date.parse(a.sentAt) - Date.parse(b.sentAt))
  const total = payouts.reduce((sum, payout) => sum + payout.amount, 0)
  const paid = payouts
    .filter((payout) => payout.paid)
    .reduce((sum, payout) => sum + payout.amount, 0)
  const paidShare = total === 0 ? 0 : Math.round((paid / total) * 100)
  const next = payouts.find((payout) => !payout.paid)

  return (
    <section className="payout" aria-labelledby="payout-title">
      <header className="payout__header">
        <h2 id="payout-title">Versements Airbnb</h2>
        <span className="payout__month">{monthName}</span>
      </header>
      <p className="payout__total">
        {formatEuros(total)}
        <small>attendus ce mois, frais d’hôte déduits</small>
      </p>
      <div
        className="payout__bar"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={paidShare}
        aria-label="Part déjà versée"
      >
        <span style={{ width: `${paidShare}%` }} />
      </div>
      <dl className="payout__split">
        <div>
          <dt>Déjà versés</dt>
          <dd>{formatEuros(paid)}</dd>
        </div>
        <div>
          <dt>À venir</dt>
          <dd>{formatEuros(total - paid)}</dd>
        </div>
      </dl>
      {next && (
        <p className="payout__next">
          Prochain versement le {formatDay(next.sentAt, TIME_ZONE)} : {formatEuros(next.amount)},{' '}
          {next.property.name}
        </p>
      )}
    </section>
  )
}
