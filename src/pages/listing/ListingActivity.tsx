import { TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { airbnbEventIcons } from '../../components/airbnbEventIcons'
import { airbnbEventLabels, incidentKindLabels } from '../../domain/labels'
import type { Property } from '../../domain/types'
import { formatDay, formatHour } from '../../lib/time'
import { useRelais } from '../../store/useRelais'

const EVENT_LIMIT = 6

export function ListingActivity({ property }: { property: Property }) {
  const { state } = useRelais()
  const timeZone = property.timeZone
  const when = (iso: string) => `${formatDay(iso, timeZone)} à ${formatHour(iso, timeZone)}`
  const rotationIds = new Set(
    state.rotations
      .filter((rotation) => rotation.propertyId === property.id)
      .map((rotation) => rotation.id),
  )
  const incidents = state.incidents.filter(
    (incident) => rotationIds.has(incident.rotationId) && !incident.closedAt,
  )
  const events = state.airbnb.events
    .filter((event) => event.propertyId === property.id)
    .toSorted((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, EVENT_LIMIT)

  return (
    <section className="listing-panel" aria-labelledby="activity-title">
      <h2 id="activity-title">Suivi</h2>
      <h3 className="listing-panel__subtitle">Incidents ouverts</h3>
      {incidents.length === 0 ? (
        <p className="listing-panel__empty">Aucun incident en cours.</p>
      ) : (
        <ul className="activity">
          {incidents.map((incident) => (
            <li
              key={incident.id}
              className={
                incident.blocking ? 'activity__item activity__item--blocking' : 'activity__item'
              }
            >
              <TriangleAlert size={16} aria-hidden="true" />
              <div>
                <p className="activity__heading">
                  <Link to={`/rotations/${incident.rotationId}`}>
                    {incidentKindLabels[incident.kind]}
                  </Link>
                  {incident.blocking && <span className="activity__tag">Bloquant</span>}
                </p>
                <p>{incident.note}</p>
                <p className="activity__date">Signalé le {when(incident.reportedAt)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <h3 className="listing-panel__subtitle">Activité Airbnb</h3>
      {events.length === 0 ? (
        <p className="listing-panel__empty">Rien de nouveau depuis la dernière synchronisation.</p>
      ) : (
        <ul className="activity">
          {events.map((event) => {
            const Icon = airbnbEventIcons[event.kind]
            return (
              <li key={event.id} className={`activity__item activity__item--${event.kind}`}>
                <Icon size={16} aria-hidden="true" />
                <div>
                  <p className="activity__heading">{airbnbEventLabels[event.kind]}</p>
                  <p>{event.summary}</p>
                  <p className="activity__date">{when(event.at)}</p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
