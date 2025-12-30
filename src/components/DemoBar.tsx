import { RotateCcw, Wifi, WifiOff } from 'lucide-react'
import { roleLabels } from '../domain/labels'
import { formatDay, formatHour } from '../lib/time'
import { useRelais } from '../store/useRelais'

export function DemoBar() {
  const { state, currentPerson, setCurrentPersonId, resetDemo, offline, setOffline } = useRelais()

  function handleReset() {
    if (window.confirm('Réinitialiser la démo ? Toutes les modifications seront perdues.')) {
      resetDemo()
    }
  }

  return (
    <div className="demo-bar" role="region" aria-label="Commandes de la démo">
      <div className="demo-bar__inner">
        <p className="demo-bar__clock">
          Démo fictive, figée au {formatDay(state.clock, 'Europe/Paris')} à{' '}
          {formatHour(state.clock, 'Europe/Paris')}
        </p>
        <label className="demo-bar__person">
          <span>Vue de</span>
          <select
            name="person"
            autoComplete="off"
            value={currentPerson.id}
            onChange={(event) => setCurrentPersonId(event.target.value)}
          >
            {state.people.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name} ({roleLabels[person.role].toLowerCase()})
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className={offline ? 'demo-bar__button demo-bar__button--offline' : 'demo-bar__button'}
          aria-pressed={offline}
          onClick={() => setOffline(!offline)}
          title="Simule une coupure réseau pour tester les erreurs d’enregistrement"
        >
          {offline ? (
            <WifiOff size={16} aria-hidden="true" />
          ) : (
            <Wifi size={16} aria-hidden="true" />
          )}
          <span>{offline ? 'Hors ligne' : 'En ligne'}</span>
        </button>
        <button type="button" className="demo-bar__button" onClick={handleReset}>
          <RotateCcw size={16} aria-hidden="true" />
          <span>Réinitialiser</span>
        </button>
      </div>
    </div>
  )
}
