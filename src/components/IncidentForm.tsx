import { useState } from 'react'
import type { FormEvent } from 'react'
import { Modal } from './Modal'
import { incidentKindLabels } from '../domain/labels'
import { simulateSave } from '../store/api'
import type { IncidentKind } from '../domain/types'
import { useRelais } from '../store/useRelais'

interface IncidentFormProps {
  rotationId: string
  propertyName: string
  onClose: () => void
}

const kinds = Object.keys(incidentKindLabels) as IncidentKind[]

export function IncidentForm({ rotationId, propertyName, onClose }: IncidentFormProps) {
  const { state, dispatch, currentPerson, offline, notify } = useRelais()
  const canFlagBlocking = currentPerson.role !== 'cleaner'
  const managers = state.people.filter((person) => person.role !== 'cleaner')

  const [kind, setKind] = useState<IncidentKind | ''>('')
  const [note, setNote] = useState('')
  const [ownerId, setOwnerId] = useState(managers[0]?.id ?? currentPerson.id)
  const [blocking, setBlocking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function handleKindChange(nextKind: IncidentKind) {
    setKind(nextKind)
    setBlocking(nextKind === 'access' || nextKind === 'water')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!kind) {
      setError('Choisissez le type d’incident.')
      return
    }
    if (!note.trim()) {
      setError('Décrivez le problème en quelques mots.')
      return
    }

    setError(null)
    setSaving(true)
    try {
      await simulateSave({ offline })
      dispatch({
        type: 'incident/report',
        incident: { rotationId, kind, note: note.trim(), blocking, ownerId },
        actorId: currentPerson.id,
      })
      notify(
        blocking
          ? 'Incident enregistré : l’arrivée est désormais à risque.'
          : 'Incident enregistré.',
      )
      onClose()
    } catch {
      setSaving(false)
      setError(
        'L’incident n’a pas pu être enregistré. Votre saisie est conservée : vérifiez la connexion puis réessayez.',
      )
    }
  }

  return (
    <Modal title="Signaler un incident" description={propertyName} onClose={onClose}>
      <form className="form" onSubmit={handleSubmit} noValidate>
        <label className="field">
          Type d’incident
          <select
            name="kind"
            autoComplete="off"
            value={kind}
            onChange={(event) => handleKindChange(event.target.value as IncidentKind)}
          >
            <option value="" disabled>
              Choisir un type
            </option>
            {kinds.map((kindOption) => (
              <option key={kindOption} value={kindOption}>
                {incidentKindLabels[kindOption]}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          Description
          <textarea
            name="note"
            autoComplete="off"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Ce que vous avez constaté, ce qui a déjà été tenté…"
          />
        </label>

        <label className="field">
          Responsable du suivi
          <select
            name="owner"
            autoComplete="off"
            value={ownerId}
            onChange={(event) => setOwnerId(event.target.value)}
          >
            {managers.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </select>
        </label>

        {canFlagBlocking ? (
          <label className="checkbox">
            <input
              type="checkbox"
              name="blocking"
              checked={blocking}
              onChange={(event) => setBlocking(event.target.checked)}
            />
            Bloque l’arrivée du prochain voyageur
          </label>
        ) : (
          <p className="field__hint">
            L’hôte décidera si cet incident bloque l’arrivée du prochain voyageur.
          </p>
        )}

        {error && (
          <p className="field__error" role="alert">
            {error}
          </p>
        )}

        <div className="form__actions">
          <button type="button" className="button" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" className="button button--primary" disabled={saving}>
            {saving ? 'Enregistrement…' : error ? 'Réessayer' : 'Enregistrer l’incident'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
