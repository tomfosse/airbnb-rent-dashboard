import { isPaidOut, payoutOf } from '../../domain/airbnb'
import type { Property } from '../../domain/types'
import { formatEuros } from '../../lib/money'
import { dateInputValue } from '../../lib/time'
import { useRelais } from '../../store/useRelais'

const TIME_ZONE = 'Europe/Paris'

export function PayoutCard({ properties }: { properties: Property[] }) {
  const { state } = useRelais()
  const now = state.clock
  const month = dateInputValue(now, TIME_ZONE).slice(0, 7)
  const monthName = new Intl.DateTimeFormat('fr-FR', { month: 'long', timeZone: TIME_ZONE }).format(
    new Date(now),
  )

  const payouts = state.bookings.flatMap((booking) => {
    const property = properties.find((place) => place.id === booking.propertyId)
    if (
      !property ||
      booking.status !== 'confirmed' ||
      dateInputValue(booking.checkIn, TIME_ZONE).slice(0, 7) !== month
    ) {
      return []
    }
    return [{ amount: payoutOf(booking, property), paid: isPaidOut(booking, now) }]
  })
  const total = payouts.reduce((sum, payout) => sum + payout.amount, 0)
  const paid = payouts
    .filter((payout) => payout.paid)
    .reduce((sum, payout) => sum + payout.amount, 0)
  const paidShare = total === 0 ? 0 : Math.round((paid / total) * 100)

  return (
    <dl className="payout">
      <dt>Versements Airbnb en {monthName}</dt>
      <dd className="payout__total">{formatEuros(total)}</dd>
      <dd className="payout__split">
        <span className="payout__bar" aria-hidden="true">
          <span style={{ width: `${paidShare}%` }} />
        </span>
        <span>{formatEuros(paid)} déjà versés</span>
        <span>{formatEuros(total - paid)} à venir</span>
      </dd>
    </dl>
  )
}
