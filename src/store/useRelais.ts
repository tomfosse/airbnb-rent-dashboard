import { useContext } from 'react'
import { RelaisContext } from './context'

export function useRelais() {
  const value = useContext(RelaisContext)
  if (!value) throw new Error('useRelais must be used inside <RelaisProvider>')
  return value
}
