import { createContext } from 'react'
import type { Person, RelaisState } from '../domain/types'
import type { AppMode } from './http'
import type { RelaisAction } from './reducer'

export interface ToastMessage {
  id: number
  text: string
}

export interface RelaisContextValue {
  mode: AppMode
  state: RelaisState
  dispatch: (action: RelaisAction) => void
  perform: (action: RelaisAction) => Promise<void>
  currentPerson: Person
  setCurrentPersonId: (personId: string) => void
  resetDemo: () => void
  signOut: () => void
  offline: boolean
  setOffline: (offline: boolean) => void
  toast: ToastMessage | null
  notify: (text: string) => void
  dismissToast: () => void
}

export const RelaisContext = createContext<RelaisContextValue | null>(null)
