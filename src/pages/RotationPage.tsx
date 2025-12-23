import { ArrowLeft, CalendarX2, SearchX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { IncidentForm } from '../components/IncidentForm'
import { marginLabel } from '../components/marginLabel'
import { StatusBadge } from '../components/StatusBadge'
import type { Mission } from '../domain/types'
import { formatDay, formatHour } from '../lib/time'
import { buildRotationView, canManageProperty } from '../store/selectors'
import { useRelais } from '../store/useRelais'
import { AssignDialog } from './rotation/AssignDialog'
import { CancelBookingDialog } from './rotation/CancelBookingDialog'
import { CausesPanel } from './rotation/CausesPanel'
import { HistoryLog } from './rotation/HistoryLog'
import { IncidentList } from './rotation/IncidentList'
import { RotationTimeline } from './rotation/RotationTimeline'
import { StepList } from './rotation/StepList'
import './RotationPage.css'

export function RotationPage() {
  const { rotationId } = useParams()
  const { state, currentPerson } = useRelais()
  const { hash } = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const [assigning, setAssigning] = useState<Mission | null>(null)
  const [reporting, setReporting] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const rotation = state.rotations.find((turnover) => turnover.id === rotationId)
  const view = rotation && buildRotationView(state, rotation)
  const targetId = decodeURIComponent(hash.slice(1))

  useEffect(() => {
    if (!targetId) return
    document.getElementById(targetId)?.scrollIntoView({ block: 'center' })
  }, [targetId])

  if (!view) {
    return (
      <EmptyState
        icon={<SearchX size={22} />}
        title="Rotation introuvable"
        action={<Link to="/">Revenir au tableau de bord</Link>}
      >
        Cette rotation n’existe pas ou a été retirée de la démo.
      </EmptyState>
    )
  }

  const { property, arrival, departure, readiness } = view
  const timeZone = property.timeZone
  const cancelled = arrival.status === 'cancelled'
  const canManage = canManageProperty(currentPerson, property.id) && !cancelled
  const requestedId = searchParams.get('attribuer')
  const requested = canManage
    ? view.missions.find((mission) => mission.id === requestedId && mission.status !== 'done')
    : undefined
  const assignTarget = assigning ?? requested ?? null
  const closeAssign = () => {
    setAssigning(null)
    if (requestedId) setSearchParams({}, { replace: true })
  }
  const when = (iso: string) => `${formatDay(iso, timeZone)} à ${formatHour(iso, timeZone)}`

  return (
    <article className="rotation">
      <Link to="/" className="rotation__back">
        <ArrowLeft size={16} aria-hidden="true" />
        Tableau de bord
      </Link>

      <header className="rotation__header">
        <div>
          <p className="rotation__address">
            {canManageProperty(currentPerson, property.id) ? (
              <Link to={`/annonces/${property.id}`}>{property.address}</Link>
            ) : (
              property.address
            )}
          </p>
          <h1>{property.name}</h1>
        </div>
        <div className="rotation__header-actions">
          {cancelled ? (
            <span className="rotation__cancelled-badge">
              <CalendarX2 size={14} aria-hidden="true" />
              Annulée
            </span>
          ) : (
            <StatusBadge status={readiness.status} />
          )}
          {canManage && (
            <Link className="button" to={`/rotations/${view.rotation.id}/simulation`}>
              Simuler une arrivée anticipée
            </Link>
          )}
          {!cancelled && (
            <button type="button" className="button" onClick={() => setReporting(true)}>
              Signaler un incident
            </button>
          )}
          {canManage && (
            <button
              type="button"
              className="button button--danger"
              onClick={() => setCancelling(true)}
            >
              Annuler la réservation
            </button>
          )}
        </div>
      </header>

      {cancelled && (
        <p className="rotation__cancelled" role="status">
          Réservation annulée : cette rotation ne fait plus partie des arrivées actives.
        </p>
      )}

      <dl className="rotation__facts">
        <div>
          <dt>Départ précédent</dt>
          <dd>{departure ? when(departure.checkOut) : 'Logement libre'}</dd>
        </div>
        <div>
          <dt>Arrivée {arrival.id}</dt>
          <dd>{when(arrival.checkIn)}</dd>
        </div>
        <div>
          <dt>Préparation terminée avant</dt>
          <dd>{formatHour(readiness.deadline, timeZone)}</dd>
        </div>
        <div>
          <dt>Marge</dt>
          <dd>{cancelled ? 'Sans objet' : marginLabel(readiness.margin)}</dd>
        </div>
      </dl>

      <div className="rotation__columns">
        <div className="rotation__main">
          {!cancelled && (
            <CausesPanel
              readiness={readiness}
              missions={view.missions}
              now={state.clock}
              timeZone={timeZone}
            />
          )}
          <IncidentList
            incidents={view.incidents}
            people={state.people}
            timeZone={timeZone}
            canManage={canManage}
            highlightedId={targetId}
          />
          <RotationTimeline view={view} now={state.clock} />
          <StepList
            view={view}
            people={state.people}
            now={state.clock}
            renderActions={(mission) =>
              canManage &&
              mission.status !== 'done' && (
                <button type="button" className="button" onClick={() => setAssigning(mission)}>
                  {mission.status === 'to_assign' ? 'Attribuer' : 'Modifier'}
                </button>
              )
            }
          />
        </div>
        <aside className="rotation__aside">
          <HistoryLog
            events={state.history.filter((event) => event.rotationId === view.rotation.id)}
            people={state.people}
            timeZone={timeZone}
          />
        </aside>
      </div>

      {cancelling && <CancelBookingDialog view={view} onClose={() => setCancelling(false)} />}
      {reporting && (
        <IncidentForm
          rotationId={view.rotation.id}
          propertyName={property.name}
          onClose={() => setReporting(false)}
        />
      )}
      {assignTarget && <AssignDialog mission={assignTarget} view={view} onClose={closeAssign} />}
    </article>
  )
}
