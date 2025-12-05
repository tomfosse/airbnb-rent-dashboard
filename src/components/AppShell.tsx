import { LogOut } from 'lucide-react'
import { Suspense, useEffect } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useRelais } from '../store/useRelais'
import { DemoBar } from './DemoBar'
import { Toast } from './Toast'
import './AppShell.css'

const managerLinks = [
  { to: '/', label: 'Tableau de bord', end: true },
  { to: '/annonces', label: 'Annonces', end: false },
  { to: '/planning', label: 'Planning', end: false },
]

const providerLinks = [{ to: '/interventions', label: 'Mes interventions', end: false }]

export function AppShell() {
  const { mode, currentPerson, signOut } = useRelais()
  const location = useLocation()
  const isProvider = currentPerson.role === 'cleaner'
  const links = isProvider ? providerLinks : managerLinks

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <div className="shell">
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      {mode === 'demo' && <DemoBar />}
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
          {mode === 'accounts' && (
            <div className="topbar__account">
              <span className="topbar__user">{currentPerson.name}</span>
              <button type="button" className="topbar__sign-out" onClick={signOut}>
                <LogOut size={16} aria-hidden="true" />
                <span>Se déconnecter</span>
              </button>
            </div>
          )}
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
