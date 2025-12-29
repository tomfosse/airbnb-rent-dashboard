import { useState } from 'react'
import type { FormEvent } from 'react'
import { Modal } from './Modal'
import { incidentKindLabels } from '../domain/labels'
import type { IncidentKind } from '../domain/types'
import { ApiError } from '../store/http'
import { useRelais } from '../store/useRelais'
import {
  clearIncidentDraft,
  loadIncidentDraft,
  newIncidentId,
  saveIncidentDraft,
} from './incidentDraft'
import type { IncidentDraft } from './incidentDraft'

interface IncidentFormProps {
  rotationId: string
  propertyName: string
  onClose: () => void
}

const kinds = Object.keys(incidentKindLabels) as IncidentKind[]

export function IncidentForm({ rotationId, propertyName, onClose }: IncidentFormProps) {
  const { state, perform, currentPerson, notify } = useRelais()
  const canFlagBlocking = currentPerson.role !== 'cleaner'
  const managers = state.people.filter((person) => person.role !== 'cleaner')

  const [restored] = useState(() => loadIncidentDraft(rotationId))
  const [draft, setDraft] = useState<IncidentDraft>(
    () =>
      restored ?? {
        id: newIncidentId(),
        kind: '',
        note: '',
        ownerId: managers[0]?.id ?? currentPerson.id,
        blocking: false,
      },
  )
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const { kind, note, ownerId, blocking } = draft

  function change(patch: Partial<IncidentDraft>) {
    const next = { ...draft, ...patch }
    setDraft(next)
    saveIncidentDraft(rotationId, next)
  }

  function handleKindChange(nextKind: IncidentKind) {
    change({ kind: nextKind, blocking: nextKind === 'access' || nextKind === 'water' })
  }

  function handleCancel() {
    clearIncidentDraft(rotationId)
    onClose()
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
      await perform({
        type: 'incident/report',
        incident: { id: draft.id, rotationId, kind, note: note.trim(), blocking, ownerId },
        actorId: currentPerson.id,
      })
      clearIncidentDraft(rotationId)
      const owner = managers.find((person) => person.id === ownerId)?.name ?? 'l’hôte'
      notify(
        blocking
          ? `Incident envoyé à ${owner}. Il bloque l’arrivée et apparaît dans ses urgences.`
          : `Incident envoyé à ${owner}.`,
      )
      onClose()
    } catch (reason) {
      setSaving(false)
      setError(
        reason instanceof ApiError && reason.status > 0
          ? reason.message
          : 'Envoi impossible, la connexion semble coupée. Votre saisie reste sur cet appareil : réessayez quand le réseau revient, l’incident ne sera pas créé deux fois.',
      )
    }
  }

  return (
    <Modal title="Signaler un incident" description={propertyName} onClose={onClose}>
      <form className="form" onSubmit={handleSubmit} noValidate>
        {restored && (
          <p className="field__hint">
            Brouillon retrouvé : cet incident n’a pas encore été envoyé.
          </p>
        )}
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
            onChange={(event) => change({ note: event.target.value })}
            placeholder="Ce que vous avez constaté, ce qui a déjà été tenté…"
          />
        </label>

        <label className="field">
          Responsable du suivi
          <select
            name="owner"
            autoComplete="off"
            value={ownerId}
            onChange={(event) => change({ ownerId: event.target.value })}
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
              onChange={(event) => change({ blocking: event.target.checked })}
            />
            Bloque l’arrivée du prochain voyageur
          </label>
        ) : (
          <p className="field__hint">
            {blocking
              ? 'Un problème d’accès ou une fuite bloque l’arrivée par défaut : l’hôte le verra dans ses urgences et pourra changer ce choix.'
              : 'L’hôte décidera si cet incident bloque l’arrivée du prochain voyageur.'}
          </p>
        )}

        {error && (
          <p className="field__error" role="alert">
            {error}
          </p>
        )}
        {saving && (
          <p className="field__hint" role="status">
            Envoi en cours, gardez cette fenêtre ouverte.
          </p>
        )}

        <div className="form__actions">
          <button type="button" className="button" onClick={handleCancel} disabled={saving}>
            Annuler
          </button>
          <button type="submit" className="button button--primary" disabled={saving}>
            {saving ? 'Envoi…' : error ? 'Réessayer l’envoi' : 'Envoyer l’incident'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
