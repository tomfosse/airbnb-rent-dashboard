import { Copy, KeyRound, Wifi } from 'lucide-react'
import type { Property } from '../../domain/types'
import { useRelais } from '../../store/useRelais'

function hourLabel(time: string) {
  return time.replace(':', ' h ')
}

export function ArrivalInfo({ property }: { property: Property }) {
  const { notify } = useRelais()

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text)
      notify(`${label} copié`)
    } catch {
      notify('La copie a échoué, sélectionnez le texte à la main')
    }
  }

  return (
    <section className="listing-panel" aria-labelledby="arrival-title">
      <h2 id="arrival-title">Accès et arrivée</h2>
      <dl className="arrival-info">
        <div>
          <dt>Arrivée</dt>
          <dd>à partir de {hourLabel(property.checkInFrom)}</dd>
        </div>
        <div>
          <dt>Départ</dt>
          <dd>avant {hourLabel(property.checkOutBefore)}</dd>
        </div>
      </dl>
      <div className="arrival-info__block">
        <p className="arrival-info__label">
          <KeyRound size={16} aria-hidden="true" />
          Accès au logement
        </p>
        <p>{property.access}</p>
      </div>
      <div className="arrival-info__block">
        <p className="arrival-info__label">
          <Wifi size={16} aria-hidden="true" />
          Wifi
        </p>
        <dl className="arrival-info__wifi">
          <div>
            <dt>Réseau</dt>
            <dd>{property.wifi.network}</dd>
          </div>
          <div>
            <dt>Mot de passe</dt>
            <dd>
              {property.wifi.password}
              <button
                type="button"
                className="arrival-info__copy"
                onClick={() => copy(property.wifi.password, 'Mot de passe wifi')}
                aria-label="Copier le mot de passe wifi"
                title="Copier"
              >
                <Copy size={14} aria-hidden="true" />
              </button>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  )
}
