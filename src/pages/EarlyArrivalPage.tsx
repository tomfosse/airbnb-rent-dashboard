import { ArrowLeft, SearchX } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { marginLabel } from '../components/marginLabel'
import { Modal } from '../components/Modal'
import type { PreparationMargin } from '../domain/schedule'
import { simulateArrival, simulationVerdict } from '../domain/simulation'
import { addMinutes, dateInputValue, formatHour, timeInputValue, toZonedIso } from '../lib/time'
import { buildRotationView } from '../store/selectors'
import { useRelais } from '../store/useRelais'
import { SimulatedSteps } from './simulation/SimulatedSteps'
import { SimulationVerdict } from './simulation/SimulationVerdict'
import './EarlyArrivalPage.css'

function marginTone(margin: PreparationMargin) {
  if (margin.kind === 'unknown') return 'unknown'
  if (margin.kind === 'known' && margin.minutes < 0) return 'over'
  return 'ok'
}

export function EarlyArrivalPage() {
  const { rotationId } = useParams()
  const { state, dispatch, currentPerson, notify } = useRelais()
  const navigate = useNavigate()
  const rotation = state.rotations.find((turnover) => turnover.id === rotationId)
  const view = rotation && buildRotationView(state, rotation)
  const [confirming, setConfirming] = useState(false)
  const [requestedTime, setRequestedTime] = useState(() =>
    view ? timeInputValue(addMinutes(view.arrival.checkIn, -30), view.property.timeZone) : '',
  )

  if (!view) {
    return (
      <EmptyState
        icon={<SearchX size={22} />}
        title="Rotation introuvable"
        action={<Link to="/">Revenir au tableau de bord</Link>}
      />
    )
  }

  const { property, arrival, missions } = view
  const timeZone = property.timeZone
  const proposedCheckIn = requestedTime
    ? toZonedIso(dateInputValue(arrival.checkIn, timeZone), requestedTime, timeZone)
    : arrival.checkIn
  const simulation = simulateArrival(arrival.checkIn, proposedCheckIn, missions)
  const verdict = simulationVerdict(simulation)
  const unchanged = proposedCheckIn === arrival.checkIn
  const blockingIncidents = view.incidents.filter(
    (incident) => incident.blocking && !incident.closedAt,
  )

  function applyProposedTime() {
    dispatch({
      type: 'booking/change-arrival',
      bookingId: arrival.id,
      checkIn: proposedCheckIn,
      actorId: currentPerson.id,
    })
    const moved = `Arrivée déplacée à ${formatHour(proposedCheckIn, timeZone)}.`
    const toMove =
      verdict.kind !== 'move'
        ? ''
        : verdict.steps.length === 1
          ? ' Une étape reste à déplacer, elle apparaît dans les urgences.'
          : ` ${verdict.steps.length} étapes restent à déplacer, elles apparaissent dans les urgences.`
    notify(moved + toMove)
    navigate(`/rotations/${rotationId}#etapes`)
  }

  return (
    <article className="simulation">
      <Link to={`/rotations/${view.rotation.id}`} className="rotation__back">
        <ArrowLeft size={16} aria-hidden="true" />
        {property.name}
      </Link>

      <header>
        <h1>Simuler une arrivée anticipée</h1>
        <p className="simulation__intro">
          Vérifiez la marge de préparation avant de répondre au voyageur. Rien n’est modifié tant
          que vous n’appliquez pas le nouvel horaire.
        </p>
      </header>

      <div className="simulation__inputs">
        <div className="simulation__current">
          <span>Arrivée enregistrée</span>
          <strong className="tabular">{formatHour(arrival.checkIn, timeZone)}</strong>
        </div>
        <label className="field">
          Heure demandée par le voyageur
          <input
            type="time"
            name="requested-arrival"
            autoComplete="off"
            value={requestedTime}
            onChange={(event) => setRequestedTime(event.target.value)}
          />
        </label>
      </div>

      {!unchanged && (
        <SimulationVerdict
          verdict={verdict}
          deadline={simulation.deadline}
          rotationId={view.rotation.id}
          blockingIncidents={blockingIncidents}
          people={state.people}
          timeZone={timeZone}
        />
      )}

      <div className="simulation__compare">
        <div className={`margin-card margin-card--${marginTone(simulation.before)}`}>
          <span>Aujourd’hui, arrivée à {formatHour(arrival.checkIn, timeZone)}</span>
          <strong>{marginLabel(simulation.before)}</strong>
          <small>
            Préparation à terminer avant {formatHour(simulation.currentDeadline, timeZone)}
          </small>
        </div>
        <div className={`margin-card margin-card--${marginTone(simulation.after)}`}>
          <span>Si l’arrivée passe à {formatHour(proposedCheckIn, timeZone)}</span>
          <strong>{marginLabel(simulation.after)}</strong>
          <small>Préparation à terminer avant {formatHour(simulation.deadline, timeZone)}</small>
        </div>
      </div>

      <SimulatedSteps simulation={simulation} people={state.people} timeZone={timeZone} />

      <footer className="simulation__apply">
        <p>
          L’arrivée enregistrée reste à <strong>{formatHour(arrival.checkIn, timeZone)}</strong>{' '}
          tant que vous n’appliquez pas le nouvel horaire.
        </p>
        <button
          type="button"
          className="button button--primary"
          disabled={unchanged}
          onClick={() => setConfirming(true)}
        >
          Appliquer {formatHour(proposedCheckIn, timeZone)} à la réservation
        </button>
      </footer>

      {confirming && (
        <Modal
          title="Modifier l’heure d’arrivée ?"
          description={`${property.name}, réservation ${arrival.id}`}
          onClose={() => setConfirming(false)}
        >
          <div className="form">
            <p className="simulation__change tabular">
              <del>{formatHour(arrival.checkIn, timeZone)}</del> →{' '}
              <strong>{formatHour(proposedCheckIn, timeZone)}</strong>
            </p>
            {verdict.kind === 'move' && (
              <p className="field__error">
                {marginLabel(simulation.after)} : l’arrivée passera à risque. Les créneaux ne sont
                pas déplacés, il restera à revoir{' '}
                {verdict.steps.map((step) => step.mission.label.toLowerCase()).join(' et ')}.
              </p>
            )}
            {verdict.kind === 'unknown' && (
              <p className="field__error">
                {marginLabel(simulation.after)} : la marge restera inconnue tant que le créneau
                manque.
              </p>
            )}
            <div className="form__actions">
              <button type="button" className="button" onClick={() => setConfirming(false)}>
                Garder {formatHour(arrival.checkIn, timeZone)}
              </button>
              <button type="button" className="button button--primary" onClick={applyProposedTime}>
                Confirmer {formatHour(proposedCheckIn, timeZone)}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </article>
  )
}
