import { formatDay, formatHour, isSameDay, minutesBetween } from '../../lib/time'
import { useRelais } from '../../store/useRelais'

const PARIS = 'Europe/Paris'

function syncAge(lastSyncAt: string, now: string) {
  const minutes = minutesBetween(lastSyncAt, now)
  if (minutes < 1) return 'à l’instant'
  if (minutes < 60) return `il y a ${minutes} min`
  if (minutes < 24 * 60) return `il y a ${Math.floor(minutes / 60)} h`
  return `le ${formatDay(lastSyncAt, PARIS)}`
}

export function SyncStatus() {
  const { state, mode } = useRelais()
  const { lastSyncAt } = state.airbnb

  if (!lastSyncAt) {
    return (
      <p className="sync sync--idle">
        <span className="sync__dot" aria-hidden="true" />
        Airbnb pas encore synchronisé
      </p>
    )
  }

  const today = isSameDay(lastSyncAt, state.clock, PARIS)

  if (mode === 'demo') {
    return (
      <p className="sync">
        <span className="sync__dot" aria-hidden="true" />
        Activité Airbnb simulée pour la démo
      </p>
    )
  }

  return (
    <p className="sync">
      <span className="sync__dot" aria-hidden="true" />
      {today ? `Airbnb synchronisé à ${formatHour(lastSyncAt, PARIS)}` : 'Airbnb synchronisé'}
      <span className="sync__age">{syncAge(lastSyncAt, state.clock)}</span>
    </p>
  )
}
