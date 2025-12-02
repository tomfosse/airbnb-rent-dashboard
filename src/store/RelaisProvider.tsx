import { useCallback, useEffect, useMemo, useReducer, useState } from 'react'
import type { ReactNode } from 'react'
import { createDemoState } from '../data/demo'
import { RelaisContext } from './context'
import type { ToastMessage } from './context'
import { relaisReducer } from './reducer'
import { loadDemoState, saveDemoState } from './storage'

const PERSON_KEY = 'relais:person'

export function RelaisProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(relaisReducer, undefined, loadDemoState)
  const [offline, setOffline] = useState(false)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const [currentPersonId, setStoredPersonId] = useState(
    () => window.localStorage.getItem(PERSON_KEY) ?? 'nora',
  )

  useEffect(() => {
    saveDemoState(state)
  }, [state])

  const setCurrentPersonId = useCallback((personId: string) => {
    window.localStorage.setItem(PERSON_KEY, personId)
    setStoredPersonId(personId)
  }, [])

  const currentPerson =
    state.people.find((person) => person.id === currentPersonId) ?? state.people[0]

  const notify = useCallback((text: string) => {
    setToast({ id: Date.now(), text })
  }, [])

  const dismissToast = useCallback(() => setToast(null), [])

  const resetDemo = useCallback(() => {
    dispatch({ type: 'state/replace', state: createDemoState() })
    notify('La démo a été réinitialisée.')
  }, [notify])

  const value = useMemo(
    () => ({
      state,
      dispatch,
      currentPerson,
      setCurrentPersonId,
      resetDemo,
      offline,
      setOffline,
      toast,
      notify,
      dismissToast,
    }),
    [state, currentPerson, setCurrentPersonId, resetDemo, offline, toast, notify, dismissToast],
  )

  return <RelaisContext value={value}>{children}</RelaisContext>
}
