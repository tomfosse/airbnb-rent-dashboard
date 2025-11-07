import { RotateCcw, Wifi, WifiOff } from 'lucide-react'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import { roleLabels } from '../domain/labels'
import { useRelais } from '../store/useRelais'
import { Toast } from './Toast'
import './AppShell.css'

const managerLinks = [
  { to: '/', label: 'Aujourd’hui', end: true },
  { to: '/planning', label: 'Planning', end: false },
  { to: '/passation', label: 'Passation', end: false },
  { to: '/historique', label: 'Historique', end: false },
  { to: '/interventions', label: 'Mes interventions', end: false },
]

const providerLinks = [{ to: '/interventions', label: 'Mes interventions', end: false }]

export function AppShell() {
  const { state, currentPerson, setCurrentPersonId, resetDemo, offline, setOffline } = useRelais()
  const location = useLocation()
  const isProvider = currentPerson.role === 'cleaner'
  const links = isProvider ? providerLinks : managerLinks

  function handleReset() {
    if (window.confirm('Réinitialiser la démo ? Toutes les modifications seront perdues.')) {
      resetDemo()
    }
  }

  return (
    <div className="shell">
      <header className="shell__header">
        <Link className="shell__brand" to={links[0].to}>
          <img src="/relais.svg" alt="" width={28} height={28} />
          Relais
        </Link>
        <nav className="shell__nav" aria-label="Navigation principale">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className="shell__link">
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="shell__tools">
          <label className="shell__person">
            <span className="shell__person-label">Vue de</span>
            <select
              value={currentPerson.id}
              onChange={(event) => setCurrentPersonId(event.target.value)}
            >
              {state.people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name} · {roleLabels[person.role]}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={offline ? 'shell__reset shell__reset--offline' : 'shell__reset'}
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
          <button
            type="button"
            className="shell__reset"
            onClick={handleReset}
            aria-label="Réinitialiser la démo"
          >
            <RotateCcw size={16} aria-hidden="true" />
            <span>Réinitialiser la démo</span>
          </button>
        </div>
      </header>
      <main className="shell__main">
        {isProvider && location.pathname !== '/interventions' ? (
          <Navigate to="/interventions" replace />
        ) : (
          <Outlet />
        )}
      </main>
      <Toast />
    </div>
  )
}
