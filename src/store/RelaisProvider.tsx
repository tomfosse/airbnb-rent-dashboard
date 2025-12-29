import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Person, RelaisState } from '../domain/types'
import { LoginPage } from '../pages/LoginPage'
import { simulateSave } from './api'
import { RelaisContext } from './context'
import type { ToastMessage } from './context'
import { api, ApiError } from './http'
import type { AppMode } from './http'
import { relaisReducer } from './reducer'
import type { RelaisAction } from './reducer'
import { loadDemoState, saveDemoState } from './storage'

const PERSON_KEY = 'relais:person'

type Boot =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'signed-out' }
  | { status: 'ready'; mode: AppMode; snapshot: RelaisState; user: Person | null }

export function RelaisProvider({ children }: { children: ReactNode }) {
  const [boot, setBoot] = useState<Boot>({ status: 'loading' })

  const start = useCallback(async () => {
    try {
      const session = await api.session()
      if (session.mode === 'accounts' && !session.user) {
        setBoot({ status: 'signed-out' })
        return
      }
      const snapshot = await api.state()
      setBoot({
        status: 'ready',
        mode: session.mode,
        snapshot,
        user: session.mode === 'accounts' ? session.user : null,
      })
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setBoot({ status: 'signed-out' })
        return
      }
      setBoot({
        status: 'error',
        message: error instanceof Error ? error.message : 'Le chargement a échoué.',
      })
    }
  }, [])

  useEffect(() => {
    void start()
  }, [start])

  switch (boot.status) {
    case 'loading':
      return <p className="boot">Chargement de Rent manager…</p>
    case 'error':
      return (
        <div className="boot" role="alert">
          <p>{boot.message}</p>
          <button type="button" className="button" onClick={() => void start()}>
            Réessayer
          </button>
        </div>
      )
    case 'signed-out':
      return <LoginPage onSignedIn={() => void start()} />
    case 'ready':
      return (
        <Workspace mode={boot.mode} snapshot={boot.snapshot} user={boot.user}>
          {children}
        </Workspace>
      )
  }
}

interface WorkspaceProps {
  mode: AppMode
  snapshot: RelaisState
  user: Person | null
  children: ReactNode
}

function Workspace({ mode, snapshot, user, children }: WorkspaceProps) {
  const demo = mode === 'demo'
  const [baseline, setBaseline] = useState(snapshot)
  const [state, dispatch] = useReducer(relaisReducer, snapshot, (initial) =>
    demo ? loadDemoState(initial) : initial,
  )
  const latest = useRef(state)
  const [offline, setOffline] = useState(false)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const [personId, setPersonId] = useState(
    () => (demo ? window.localStorage.getItem(PERSON_KEY) : null) ?? user?.id ?? '',
  )

  useEffect(() => {
    latest.current = state
    if (demo) saveDemoState(baseline, state)
  }, [demo, baseline, state])

  const notify = useCallback((text: string) => {
    setToast({ id: Date.now(), text })
  }, [])

  const dismissToast = useCallback(() => setToast(null), [])

  const setCurrentPersonId = useCallback((nextId: string) => {
    window.localStorage.setItem(PERSON_KEY, nextId)
    setPersonId(nextId)
  }, [])

  const perform = useCallback(
    async (action: RelaisAction) => {
      if (demo) {
        await simulateSave({ offline })
        dispatch(action)
        return
      }
      const before = latest.current
      dispatch(action)
      try {
        const saved = await api.act(action)
        dispatch({ type: 'state/replace', state: saved.state })
      } catch (error) {
        const fresh = await api.state().catch(() => null)
        dispatch({ type: 'state/replace', state: fresh ?? before })
        throw error
      }
    },
    [demo, offline],
  )

  const send = useCallback(
    (action: RelaisAction) => {
      if (demo) dispatch(action)
      else
        perform(action).catch((error: unknown) =>
          notify(
            error instanceof Error ? error.message : 'La modification n’a pas été enregistrée.',
          ),
        )
    },
    [demo, perform, notify],
  )

  const resetDemo = useCallback(async () => {
    const fresh = await api.state().catch(() => null)
    if (!fresh) {
      notify('La démo n’a pas pu être rechargée, réessayez dans un instant.')
      return
    }
    setBaseline(fresh)
    dispatch({ type: 'state/replace', state: fresh })
    notify('La démo a été réinitialisée.')
  }, [notify])

  const signOut = useCallback(async () => {
    await api.signOut().catch(() => undefined)
    window.location.assign('/')
  }, [])

  const currentPerson =
    state.people.find((person) => person.id === personId) ?? user ?? state.people[0]

  const value = useMemo(
    () => ({
      mode,
      state,
      dispatch: send,
      perform,
      currentPerson,
      setCurrentPersonId,
      resetDemo: () => void resetDemo(),
      signOut: () => void signOut(),
      offline,
      setOffline,
      toast,
      notify,
      dismissToast,
    }),
    [
      mode,
      state,
      send,
      perform,
      currentPerson,
      setCurrentPersonId,
      resetDemo,
      signOut,
      offline,
      toast,
      notify,
      dismissToast,
    ],
  )

  return <RelaisContext value={value}>{children}</RelaisContext>
}
