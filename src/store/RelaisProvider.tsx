import { useCallback, useMemo, useReducer, useState } from 'react'
import type { ReactNode } from 'react'
import { createDemoState } from '../data/demo'
import { RelaisContext } from './context'
import { relaisReducer } from './reducer'

export function RelaisProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(relaisReducer, undefined, createDemoState)
  const [currentPersonId, setCurrentPersonId] = useState('nora')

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
