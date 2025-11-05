import { CircleCheck, X } from 'lucide-react'
import { useEffect } from 'react'
import { useRelais } from '../store/useRelais'
import './Toast.css'

const VISIBLE_MS = 4000

export function Toast() {
  const { toast, dismissToast } = useRelais()

  useEffect(() => {
    if (!toast) return
    window.setTimeout(dismissToast, VISIBLE_MS)
  }, [toast, dismissToast])

  if (!toast) return null

  return (
    <div className="toast" role="alert">
      <CircleCheck size={18} aria-hidden="true" />
      <span>{toast.text}</span>
      <button type="button" onClick={dismissToast} aria-label="Fermer le message">
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  )
}
