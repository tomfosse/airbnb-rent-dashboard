import { Link, NavLink, Outlet } from 'react-router-dom'
import './AppShell.css'

const links = [{ to: '/', label: 'Aujourd’hui', end: true }]

export function AppShell() {
  return (
    <div className="shell">
      <header className="shell__header">
        <Link className="shell__brand" to="/">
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
      </header>
      <main className="shell__main">
        <Outlet />
      </main>
    </div>
  )
}
