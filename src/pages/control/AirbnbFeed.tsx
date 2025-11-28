import { Banknote, CalendarClock, CalendarPlus, CalendarX2, MessageSquare } from 'lucide-react'
import type { AirbnbEventKind, Property } from '../../domain/types'
import { formatDay, formatHour, isSameDay } from '../../lib/time'
import { useRelais } from '../../store/useRelais'

const icons: Record<AirbnbEventKind, typeof Banknote> = {
  reservation_created: CalendarPlus,
  reservation_changed: CalendarClock,
  reservation_cancelled: CalendarX2,
  guest_message: MessageSquare,
  payout_sent: Banknote,
}

const kindLabels: Record<AirbnbEventKind, string> = {
  reservation_created: 'Nouvelle réservation',
  reservation_changed: 'Réservation modifiée',
  reservation_cancelled: 'Réservation annulée',
  guest_message: 'Message voyageur',
  payout_sent: 'Versement',
}

export function AirbnbFeed({ properties }: { properties: Property[] }) {
  const { state } = useRelais()
  const nameOf = (propertyId: string) =>
    properties.find((property) => property.id === propertyId)?.name
  const events = state.airbnb.events
    .filter((event) => nameOf(event.propertyId))
    .toSorted((a, b) => Date.parse(b.at) - Date.parse(a.at))

  return (
    <section className="control-panel feed" aria-labelledby="feed-title">
      <div className="feed__header">
        <h2 id="feed-title">Activité Airbnb</h2>
        <p className="feed__source">Résumé par IA</p>
      </div>
      <ol className="feed__list">
        {events.map((event) => {
          const Icon = icons[event.kind]
          return (
            <li key={event.id} className="feed__item">
              <Icon size={16} aria-hidden="true" />
              <div>
                <p className="feed__heading">
                  <span>{kindLabels[event.kind]}</span>
                  <time dateTime={event.at}>
                    {isSameDay(event.at, state.clock, 'Europe/Paris')
                      ? formatHour(event.at, 'Europe/Paris')
                      : `${formatDay(event.at, 'Europe/Paris')} à ${formatHour(event.at, 'Europe/Paris')}`}
                  </time>
                </p>
                <p className="feed__summary" title={event.summary}>
                  {event.summary}
                </p>
                <p className="feed__property">{nameOf(event.propertyId)}</p>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
