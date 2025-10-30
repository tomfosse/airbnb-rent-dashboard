import { ShieldAlert, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '../components/StatusBadge'
import { incidentKindLabels } from '../domain/labels'
import { formatDay, formatHour } from '../lib/time'
import { compareArrivals, upcomingArrivals } from '../store/selectors'
import { useRelais } from '../store/useRelais'
import './HandoffPage.css'

const HANDOFF_WINDOW_HOURS = 72

export function HandoffPage() {
  const { state, currentPerson } = useRelais()
  const watched = upcomingArrivals(state, currentPerson, HANDOFF_WINDOW_HOURS)
    .filter(
      (view) => view.readiness.status === 'at_risk' || view.readiness.status === 'to_organize',
    )
    .sort(compareArrivals)
  const openIncidents = upcomingArrivals(state, currentPerson, HANDOFF_WINDOW_HOURS).flatMap(
    (view) =>
      view.incidents
        .filter((incident) => !incident.closedAt)
        .map((incident) => ({ incident, view })),
  )
  const nameOf = (personId: string) =>
    state.people.find((person) => person.id === personId)?.name ?? 'Personne inconnue'

  return (
    <section className="handoff">
      <header>
        <h1>Passation</h1>
        <p className="handoff__intro">
          Ce qu’il faut savoir pour reprendre la main sur les trois prochains jours.
        </p>
      </header>

      <section className="rotation__panel" aria-labelledby="watched-title">
        <h2 id="watched-title">
          <TriangleAlert size={18} aria-hidden="true" />
          Arrivées à surveiller
        </h2>
        {watched.length === 0 ? (
          <p className="handoff__empty">Aucune arrivée à risque ou à organiser.</p>
        ) : (
          <ul className="handoff__list">
            {watched.map((view) => (
              <li key={view.rotation.id}>
                <span className="tabular handoff__when">
                  {formatDay(view.arrival.checkIn, view.property.timeZone)} ·{' '}
                  {formatHour(view.arrival.checkIn, view.property.timeZone)}
                </span>
                <Link to={`/rotations/${view.rotation.id}`}>{view.property.name}</Link>
                <StatusBadge status={view.readiness.status} />
                <span className="handoff__cause">
                  {view.readiness.causes.map((cause) => cause.label).join(' · ')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rotation__panel" aria-labelledby="open-incidents-title">
        <h2 id="open-incidents-title">
          <ShieldAlert size={18} aria-hidden="true" />
          Incidents ouverts
        </h2>
        {openIncidents.length === 0 ? (
          <p className="handoff__empty">Aucun incident ouvert.</p>
        ) : (
          <ul className="handoff__list">
            {openIncidents.map(({ incident, view }) => (
              <li key={incident.id}>
                <Link to={`/rotations/${view.rotation.id}`}>{view.property.name}</Link>
                <strong>{incidentKindLabels[incident.kind]}</strong>
                {incident.blocking && <span className="incident__flag">Bloque l’arrivée</span>}
                <span className="handoff__cause">
                  {incident.note} · suivi par {nameOf(incident.ownerId)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  )
}
