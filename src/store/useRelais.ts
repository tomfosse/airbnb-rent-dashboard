import { use } from 'react'
import { RelaisContext } from './context'

export function useRelais() {
  const value = use(RelaisContext)
  if (!value) throw new Error('useRelais must be used inside <RelaisProvider>')
  return value
}
