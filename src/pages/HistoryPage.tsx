import { History } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import type { Booking, Property, Rotation, RotationOutcome } from '../domain/types'
import { formatDay, formatDuration, formatHour } from '../lib/time'
import { canManageProperty } from '../store/selectors'
import { useRelais } from '../store/useRelais'
import { DelayCauses } from './history/DelayCauses'
import './HistoryPage.css'

interface PastRotation {
  rotation: Rotation
  outcome: RotationOutcome
  property: Property
  arrival: Booking
}

export function HistoryPage() {
  const { state, currentPerson } = useRelais()
  const [searchParams, setSearchParams] = useSearchParams()
  const propertyId = searchParams.get('logement') ?? 'all'
  const setPropertyId = (nextId: string) =>
    setSearchParams(nextId === 'all' ? {} : { logement: nextId }, { replace: true })
  const properties = state.properties.filter((property) =>
    canManageProperty(currentPerson, property.id),
  )

  const pastRotations = state.rotations
    .map((rotation): PastRotation | null => {
      const property = properties.find((place) => place.id === rotation.propertyId)
      const arrival = state.bookings.find((booking) => booking.id === rotation.arrivalId)
      if (!rotation.outcome || !property || !arrival) return null
      return { rotation, outcome: rotation.outcome, property, arrival }
    })
    .filter((past): past is PastRotation => past !== null)
    .filter((past) => propertyId === 'all' || past.property.id === propertyId)
    .sort((a, b) => Date.parse(b.arrival.checkIn) - Date.parse(a.arrival.checkIn))

  return (
    <section className="history">
      <header className="history__header">
        <div>
          <h1>Historique des rotations</h1>
          <p className="history__intro">Retrouvez les retards passés et leurs causes.</p>
        </div>
        <label className="field">
          Logement
          <select
            name="property"
            autoComplete="off"
            value={propertyId}
            onChange={(event) => setPropertyId(event.target.value)}
          >
            <option value="all">Tous les logements</option>
            {properties.map((property) => (
              <option key={property.id} value={property.id}>
                {property.name}
              </option>
            ))}
          </select>
        </label>
      </header>

      {pastRotations.length === 0 ? (
        <EmptyState icon={<History size={22} />} title="Aucune rotation passée">
          Les rotations terminées apparaîtront ici avec leurs éventuels retards.
        </EmptyState>
      ) : (
        <>
          <DelayCauses outcomes={pastRotations.map((past) => past.outcome)} />
          <table className="history__table">
            <thead>
              <tr>
                <th scope="col">Arrivée</th>
                <th scope="col">Logement</th>
                <th scope="col">Prêt à</th>
                <th scope="col">Retard</th>
                <th scope="col">Cause</th>
              </tr>
            </thead>
            <tbody>
              {pastRotations.map(({ rotation, outcome, property, arrival }) => (
                <tr
                  key={rotation.id}
                  className={outcome.delayMinutes > 0 ? 'history__late' : undefined}
                >
                  <td className="tabular">
                    {formatDay(arrival.checkIn, property.timeZone)} ·{' '}
                    {formatHour(arrival.checkIn, property.timeZone)}
                  </td>
                  <th scope="row">{property.name}</th>
                  <td className="tabular">{formatHour(outcome.readyAt, property.timeZone)}</td>
                  <td>
                    {outcome.delayMinutes > 0 ? formatDuration(outcome.delayMinutes) : 'À l’heure'}
                  </td>
                  <td>{outcome.cause ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  )
}
