import { formatHour, minutesBetween } from '../../lib/time'
import { useRelais } from '../../store/useRelais'

export function SyncStatus() {
  const { state } = useRelais()
  const sinceSync = minutesBetween(state.airbnb.lastSyncAt, state.clock)

  return (
    <p className="sync">
      <span className="sync__dot" aria-hidden="true" />
      Airbnb synchronisé à {formatHour(state.airbnb.lastSyncAt, 'Europe/Paris')}
      <span className="sync__age">{sinceSync < 1 ? 'à l’instant' : `il y a ${sinceSync} min`}</span>
    </p>
  )
}
