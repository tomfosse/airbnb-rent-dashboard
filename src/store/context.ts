import { createContext } from 'react'
import type { Dispatch } from 'react'
import type { Person, RelaisState } from '../domain/types'
import type { RelaisAction } from './reducer'

export interface ToastMessage {
  id: number
  text: string
}

export interface RelaisContextValue {
  state: RelaisState
  dispatch: Dispatch<RelaisAction>
  currentPerson: Person
  setCurrentPersonId: (personId: string) => void
  resetDemo: () => void
  offline: boolean
  setOffline: (offline: boolean) => void
  toast: ToastMessage | null
  notify: (text: string) => void
  dismissToast: () => void
}

export const RelaisContext = createContext<RelaisContextValue | null>(null)
