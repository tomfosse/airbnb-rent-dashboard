import { useCallback, useEffect, useMemo, useReducer, useState } from 'react'
import type { ReactNode } from 'react'
import { createDemoState } from '../data/demo'
import type { RelaisState } from '../domain/types'
import { RelaisContext } from './context'
import { relaisReducer } from './reducer'

const STORAGE_KEY = 'relais:demo'
const PERSON_KEY = 'relais:person'

function loadState(): RelaisState {
  const saved = window.localStorage.getItem(STORAGE_KEY)
  return saved ? JSON.parse(saved) : createDemoState()
}

export function RelaisProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(relaisReducer, undefined, loadState)
  const [currentPersonId, setCurrentPersonId] = useState(
    () => window.localStorage.getItem(PERSON_KEY) ?? 'nora',
  )

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  useEffect(() => {
    window.localStorage.setItem(PERSON_KEY, currentPersonId)
  }, [currentPersonId])

  const currentPerson =
    state.people.find((person) => person.id === currentPersonId) ?? state.people[0]

  const resetDemo = useCallback(() => {
    dispatch({ type: 'demo/reset', state: createDemoState() })
  }, [])

  const value = useMemo(
    () => ({ state, dispatch, currentPerson, setCurrentPersonId, resetDemo }),
    [state, currentPerson, resetDemo],
  )

  return <RelaisContext.Provider value={value}>{children}</RelaisContext.Provider>
}
