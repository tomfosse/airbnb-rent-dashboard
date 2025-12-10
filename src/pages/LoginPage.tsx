import { useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '../store/http'
import './LoginPage.css'

export function LoginPage({ onSignedIn }: { onSignedIn: () => void }) {
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    if (!email || !password) {
      setError('Saisissez votre email et votre mot de passe.')
      return
    }
    setPending(true)
    setError(null)
    try {
      await api.signIn(email, password)
      onSignedIn()
    } catch (failure) {
      setPending(false)
      setError(failure instanceof Error ? failure.message : 'La connexion a échoué.')
    }
  }

  return (
    <main className="login">
      <div className="login__card">
        <p className="login__brand" translate="no">
          Rent manager
        </p>
        <h1>Connexion</h1>
        <form className="login__form" onSubmit={handleSubmit} noValidate>
          <label className="login__field">
            Email
            <input
              name="email"
              type="email"
              autoComplete="username"
              inputMode="email"
              spellCheck={false}
              required
            />
          </label>
          <label className="login__field">
            Mot de passe
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          {error && (
            <p className="login__error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="login__submit" disabled={pending}>
            {pending ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>
        <p className="login__help">Pas encore de compte ? Demandez à l’hôte de vous en créer un.</p>
      </div>
    </main>
  )
}
