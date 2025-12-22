import { ShieldAlert } from 'lucide-react'
import { incidentKindLabels } from '../../domain/labels'
import type { Incident, Person } from '../../domain/types'
import { formatHour } from '../../lib/time'
import { useRelais } from '../../store/useRelais'

interface IncidentListProps {
  incidents: Incident[]
  people: Person[]
  timeZone: string
  canManage: boolean
  highlightedId?: string
}

export function IncidentList({
  incidents,
  people,
  timeZone,
  canManage,
  highlightedId,
}: IncidentListProps) {
  const { dispatch, currentPerson, notify } = useRelais()
  const sorted = incidents.toSorted(
    (a, b) => Number(Boolean(a.closedAt)) - Number(Boolean(b.closedAt)),
  )
  const nameOf = (personId: string) =>
    people.find((person) => person.id === personId)?.name ?? 'Personne inconnue'

  if (sorted.length === 0) return null

  return (
    <section className="rotation__panel incidents" aria-labelledby="incidents-title">
      <h2 id="incidents-title">Incidents</h2>
      <ul>
        {sorted.map((incident) => (
          <li
            key={incident.id}
            id={incident.id}
            className={[
              'incident',
              incident.closedAt ? 'incident--closed' : incident.blocking && 'incident--blocking',
              incident.id === highlightedId && 'incident--highlighted',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <div className="incident__heading">
              <ShieldAlert size={18} aria-hidden="true" />
              <strong>{incidentKindLabels[incident.kind]}</strong>
              {incident.closedAt ? (
                <span className="incident__flag incident__flag--closed">Clôturé</span>
              ) : (
                incident.blocking && <span className="incident__flag">Bloque l’arrivée</span>
              )}
            </div>
            <p>{incident.note}</p>
            <p className="incident__meta">
              Signalé par {nameOf(incident.reportedBy)} à{' '}
              {formatHour(incident.reportedAt, timeZone)}
              {', '}suivi par {nameOf(incident.ownerId)}
            </p>
            {incident.closedAt && incident.closedBy && (
              <p className="incident__meta">
                Clôturé par {nameOf(incident.closedBy)} à {formatHour(incident.closedAt, timeZone)}
              </p>
            )}
            {canManage && !incident.closedAt && (
              <div className="incident__actions">
                <label className="checkbox">
                  <input
                    type="checkbox"
                    checked={incident.blocking}
                    onChange={(event) =>
                      dispatch({
                        type: 'incident/set-blocking',
                        incidentId: incident.id,
                        blocking: event.target.checked,
                        actorId: currentPerson.id,
                      })
                    }
                  />
                  Bloque l’arrivée
                </label>
                <button
                  type="button"
                  className="button"
                  onClick={() => {
                    dispatch({
                      type: 'incident/close',
                      incidentId: incident.id,
                      actorId: currentPerson.id,
                    })
                    notify('Incident clôturé, le statut de l’arrivée a été recalculé.')
                  }}
                >
                  Clôturer l’incident
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
