import { Modal } from '../../components/Modal'
import type { RotationView } from '../../store/selectors'
import { useRelais } from '../../store/useRelais'

interface CancelBookingDialogProps {
  view: RotationView
  onClose: () => void
}

export function CancelBookingDialog({ view, onClose }: CancelBookingDialogProps) {
  const { dispatch, currentPerson, notify } = useRelais()
  const engaged = view.missions.filter((mission) => mission.status !== 'done' && mission.assigneeId)

  function confirmCancellation() {
    dispatch({ type: 'booking/cancel', bookingId: view.arrival.id, actorId: currentPerson.id })
    notify(`Réservation ${view.arrival.id} annulée.`)
    onClose()
  }

  return (
    <Modal
      title="Annuler cette réservation ?"
      description={`${view.property.name} · réservation ${view.arrival.id}`}
      onClose={onClose}
    >
      <div className="form">
        <p>
          L’arrivée sortira de la liste du jour. Cette annulation ne concerne que la démo : aucune
          réservation Airbnb n’est modifiée.
        </p>
        {engaged.length > 0 && (
          <p className="field__hint">
            {engaged.length} mission(s) déjà attribuée(s) apparaîtront dans « Missions à revoir »
            pour prévenir les intervenants.
          </p>
        )}
        <div className="form__actions">
          <button type="button" className="button" onClick={onClose}>
            Garder la réservation
          </button>
          <button type="button" className="button button--danger" onClick={confirmCancellation}>
            Annuler la réservation
          </button>
        </div>
      </div>
    </Modal>
  )
}
