import { Link } from 'react-router-dom'
import { StatusBadge } from '../../components/StatusBadge'
import type { Booking, Property } from '../../domain/types'
import { formatDay, formatHour, isBefore, isSameDay } from '../../lib/time'
import { buildRotationView } from '../../store/selectors'
import { useRelais } from '../../store/useRelais'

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

export function ListingsTable({ properties }: { properties: Property[] }) {
  const { state } = useRelais()
  const now = state.clock

  const rows = properties.map((property) => {
    const stays = state.bookings
      .filter((booking) => booking.propertyId === property.id && booking.status === 'confirmed')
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

  const ordered = rows.toSorted(
    (a, b) =>
      (a.next ? Date.parse(a.next.checkIn) : Infinity) -
      (b.next ? Date.parse(b.next.checkIn) : Infinity),
  )

  return (
    <section className="control-panel listings" aria-labelledby="listings-title">
      <h2 id="listings-title">Annonces</h2>
      <table className="listings__table">
        <thead>
          <tr>
            <th scope="col">Annonce</th>
            <th scope="col">En ce moment</th>
            <th scope="col">Prochaine arrivée</th>
            <th scope="col">Préparation</th>
          </tr>
        </thead>
        <tbody>
          {ordered.map(({ property, current, next, view }) => {
            const timeZone = property.timeZone
            const situation = currentSituation(current, now, timeZone)
            return (
              <tr key={property.id}>
                <th scope="row">
                  <span className="listings__name">{property.name}</span>
                  <span className="listings__meta">Annonce {property.airbnbListingId}</span>
                </th>
                <td>
                  {situation.label}
                  {situation.detail && <span className="listings__meta">{situation.detail}</span>}
                </td>
                <td>
                  {next ? (
                    <>
                      {formatDay(next.checkIn, timeZone)} à {formatHour(next.checkIn, timeZone)}
                      <span className="listings__meta">
                        {next.guestName}, {next.airbnbCode}
                      </span>
                    </>
                  ) : (
                    <span className="listings__meta">Aucune réservation</span>
                  )}
                </td>
                <td>
                  {view ? (
                    <Link to={`/rotations/${view.rotation.id}`} className="listings__status">
                      <StatusBadge status={view.readiness.status} />
                    </Link>
                  ) : (
                    <span className="listings__meta">Rien à préparer</span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}
