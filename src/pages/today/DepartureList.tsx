import { LogOut } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatHour } from '../../lib/time'
import type { DepartureView } from '../../store/selectors'

export function DepartureList({ departures }: { departures: DepartureView[] }) {
  return (
    <section className="control-panel departures" aria-labelledby="departures-title">
      <h2 id="departures-title">
        <LogOut size={18} aria-hidden="true" />
        Départs
      </h2>
      {departures.length === 0 ? (
        <p className="departures__empty">Aucun départ dans les prochaines 24 heures.</p>
      ) : (
        <ul>
          {departures.map(({ booking, property, nextRotationId }) => (
            <li key={booking.id}>
              <span className="departures__hour tabular">
                {formatHour(booking.checkOut, property.timeZone)}
              </span>
              <span className="departures__place">
                {nextRotationId ? (
                  <Link to={`/rotations/${nextRotationId}`}>{property.name}</Link>
                ) : (
                  property.name
                )}
                <small>Réservation {booking.id}</small>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
