import { Check, CheckCheck, Clock, MapPin, TriangleAlert, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { IncidentForm } from '../../components/IncidentForm'
import { missionStatusLabels } from '../../domain/labels'
import { formatDay, formatHour } from '../../lib/time'
import { canManageProperty } from '../../store/selectors'
import type { AssignedMission } from '../../store/selectors'
import { useRelais } from '../../store/useRelais'

interface MissionCardProps {
  assignment: AssignedMission
  highlighted?: boolean
}

export function MissionCard({ assignment, highlighted = false }: MissionCardProps) {
  const { mission, property, arrival } = assignment
  const { dispatch, currentPerson, notify } = useRelais()
  const timeZone = property.timeZone
  const actorId = currentPerson.id
  const [reporting, setReporting] = useState(false)

  function answer(
    type: 'mission/accept' | 'mission/decline' | 'mission/complete',
    message: string,
  ) {
    dispatch({ type, missionId: mission.id, actorId })
    notify(message)
  }

  return (
    <article
      className={`mission-card mission-card--${mission.status}${highlighted ? ' mission-card--next' : ''}`}
    >
      <header className="mission-card__header">
        <h3>{mission.label}</h3>
        <span className={`step__status step__status--${mission.status}`}>
          {missionStatusLabels[mission.status]}
        </span>
      </header>
      <p className="mission-card__line">
        <Clock size={16} aria-hidden="true" />
        <span className="tabular">
          {mission.start && mission.end
            ? `${formatDay(mission.start, timeZone)}, ${formatHour(mission.start, timeZone)} – ${formatHour(mission.end, timeZone)}`
            : 'Créneau à confirmer'}
        </span>
      </p>
      <p className="mission-card__line">
        <MapPin size={16} aria-hidden="true" />
        <span>
          <strong>{property.name}</strong>
          <br />
          {property.address}
        </span>
      </p>
      {currentPerson.role !== 'cleaner' && canManageProperty(currentPerson, property.id) && (
        <Link className="mission-card__sheet" to={`/rotations/${mission.rotationId}`}>
          Ouvrir la fiche de rotation
        </Link>
      )}
      <p className="mission-card__arrival">
        Prochaine arrivée à {formatHour(arrival.checkIn, timeZone)}
      </p>
      {mission.instructions && <p className="mission-card__instructions">{mission.instructions}</p>}
      {mission.status !== 'done' && (
        <div className="mission-card__actions">
          {mission.status === 'proposed' && (
            <>
              <button
                type="button"
                className="button button--primary"
                onClick={() =>
                  answer('mission/accept', `${mission.label} accepté, l’hôte est prévenu.`)
                }
              >
                <Check size={18} aria-hidden="true" />
                Accepter
              </button>
              <button
                type="button"
                className="button button--danger"
                onClick={() =>
                  answer('mission/decline', `${mission.label} refusé, la mission revient à l’hôte.`)
                }
              >
                <X size={18} aria-hidden="true" />
                Refuser
              </button>
            </>
          )}
          {mission.status === 'accepted' && (
            <>
              <button
                type="button"
                className="button button--primary"
                onClick={() =>
                  answer('mission/complete', `${mission.label} terminé à ${property.name}.`)
                }
              >
                <CheckCheck size={18} aria-hidden="true" />
                Terminer
              </button>
              <button
                type="button"
                className="button button--danger"
                onClick={() => setReporting(true)}
              >
                <TriangleAlert size={18} aria-hidden="true" />
                Signaler un incident
              </button>
            </>
          )}
        </div>
      )}
      {reporting && (
        <IncidentForm
          rotationId={mission.rotationId}
          propertyName={property.name}
          onClose={() => setReporting(false)}
        />
      )}
    </article>
  )
}
