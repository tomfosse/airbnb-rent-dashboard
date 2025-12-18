import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

interface CrashScreenProps {
  children: ReactNode
}

interface CrashScreenState {
  crashed: boolean
}

export class CrashScreen extends Component<CrashScreenProps, CrashScreenState> {
  state: CrashScreenState = { crashed: false }

  static getDerivedStateFromError(): CrashScreenState {
    return { crashed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Rent manager : erreur d’affichage', error, info.componentStack)
  }

  render() {
    if (!this.state.crashed) return this.props.children
    return (
      <div className="boot" role="alert">
        <p>Cette page n’a pas pu s’afficher. Vos données enregistrées ne sont pas touchées.</p>
        <button type="button" className="button" onClick={() => window.location.reload()}>
          Recharger la page
        </button>
      </div>
    )
  }
}
