import { ArrowLeft, SearchX } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { marginLabel } from '../components/marginLabel'
import { StatusBadge } from '../components/StatusBadge'
import { formatDay, formatHour } from '../lib/time'
import { buildRotationView } from '../store/selectors'
import { useRelais } from '../store/useRelais'
import { CausesPanel } from './rotation/CausesPanel'
import { HistoryLog } from './rotation/HistoryLog'
import { RotationTimeline } from './rotation/RotationTimeline'
import { StepList } from './rotation/StepList'
import './RotationPage.css'

export function RotationPage() {
  const { rotationId } = useParams()
  const { state } = useRelais()
  const rotation = state.rotations.find((item) => item.id === rotationId)
  const view = rotation && buildRotationView(state, rotation)

  if (!view) {
    return (
      <EmptyState
        icon={<SearchX size={22} />}
        title="Rotation introuvable"
        action={<Link to="/">Revenir à Aujourd’hui</Link>}
      >
        Cette rotation n’existe pas ou a été retirée de la démo.
      </EmptyState>
    )
  }

  const { property, arrival, departure, readiness } = view
  const timeZone = property.timeZone
  const when = (iso: string) => `${formatDay(iso, timeZone)} · ${formatHour(iso, timeZone)}`

  return (
    <article className="rotation">
      <Link to="/" className="rotation__back">
        <ArrowLeft size={16} aria-hidden="true" />
        Aujourd’hui
      </Link>

      <header className="rotation__header">
        <div>
          <p className="rotation__address">{property.address}</p>
          <h1>{property.name}</h1>
        </div>
        <StatusBadge status={readiness.status} />
      </header>

      <dl className="rotation__facts">
        <div>
          <dt>Départ précédent</dt>
          <dd>{departure ? when(departure.checkOut) : 'Logement libre'}</dd>
        </div>
        <div>
          <dt>Arrivée · {arrival.id}</dt>
          <dd>{when(arrival.checkIn)}</dd>
        </div>
        <div>
          <dt>Préparation terminée avant</dt>
          <dd>{formatHour(readiness.deadline, timeZone)}</dd>
        </div>
        <div>
          <dt>Marge</dt>
          <dd>{marginLabel(readiness.margin)}</dd>
        </div>
      </dl>

      <div className="rotation__columns">
        <div className="rotation__main">
          <CausesPanel causes={readiness.causes} />
          <RotationTimeline view={view} now={state.clock} />
          <StepList view={view} people={state.people} />
        </div>
        <aside className="rotation__aside">
          <HistoryLog
            events={state.history.filter((event) => event.rotationId === view.rotation.id)}
            people={state.people}
            timeZone={timeZone}
          />
        </aside>
      </div>
    </article>
  )
}
