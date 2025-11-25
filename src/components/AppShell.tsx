import { RotateCcw, Wifi, WifiOff } from 'lucide-react'
import { Suspense } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import { roleLabels } from '../domain/labels'
import { formatDay, formatHour } from '../lib/time'
import { useRelais } from '../store/useRelais'
import { Toast } from './Toast'
import './AppShell.css'

const managerLinks = [
  { to: '/', label: 'Aujourd’hui', end: true },
  { to: '/pilotage', label: 'Pilotage', end: false },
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
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      <div className="demo-bar" role="region" aria-label="Commandes de la démo">
        <div className="demo-bar__inner">
          <p className="demo-bar__clock">
            Démo arrêtée au {formatDay(state.clock, 'Europe/Paris')},{' '}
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
      <header className="topbar">
        <div className="topbar__inner">
          <Link className="topbar__brand" to={links[0].to} translate="no">
            Rent manager
          </Link>
          <nav className="topbar__nav" aria-label="Navigation principale">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className="topbar__link">
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main id="contenu" className="shell__main" tabIndex={-1}>
        {isProvider && location.pathname !== '/interventions' ? (
          <Navigate to="/interventions" replace />
        ) : (
          <Suspense fallback={<p className="shell__loading">Chargement de la page…</p>}>
            <Outlet />
          </Suspense>
        )}
      </main>
      <Toast />
    </div>
  )
}
