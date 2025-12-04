import type { Person, RelaisState } from '../domain/types'
import type { RelaisAction } from './reducer'

export type AppMode = 'demo' | 'accounts'

export type SessionInfo = { mode: 'demo' } | { mode: 'accounts'; user: Person | null }

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      credentials: 'same-origin',
      ...init,
      headers: init.body ? { 'content-type': 'application/json', ...init.headers } : init.headers,
    })
  } catch {
    throw new ApiError(0, 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.')
  }
  if (response.status === 204) return undefined as T
  const body = (await response.json().catch(() => null)) as { message?: string } | null
  if (!response.ok) {
    throw new ApiError(response.status, body?.message ?? 'Le serveur a renvoyé une erreur.')
  }
  return body as T
}

export const api = {
  session: () => request<SessionInfo>('/session'),
  signIn: (email: string, password: string) =>
    request<SessionInfo>('/session', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  signOut: () => request<void>('/session', { method: 'DELETE' }),
  state: () => request<RelaisState>('/state'),
  act: (action: RelaisAction) =>
    request<{ state: RelaisState }>('/actions', {
      method: 'POST',
      body: JSON.stringify({ action }),
    }),
}
