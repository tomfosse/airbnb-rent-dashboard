import { CircleCheck, X } from 'lucide-react'
import { useEffect } from 'react'
import { useRelais } from '../store/useRelais'
import './Toast.css'

const VISIBLE_MS = 4000

export function Toast() {
  const { toast, dismissToast } = useRelais()

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(dismissToast, VISIBLE_MS)
    return () => window.clearTimeout(timer)
  }, [toast, dismissToast])

  return (
    <div className="toast-region" role="status" aria-live="polite">
      {toast && (
        <div className="toast" key={toast.id}>
          <CircleCheck size={18} aria-hidden="true" />
          <span>{toast.text}</span>
          <button type="button" onClick={dismissToast} aria-label="Fermer le message">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
