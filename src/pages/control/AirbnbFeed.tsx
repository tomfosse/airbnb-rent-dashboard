import { Check } from 'lucide-react'
import { airbnbEventIcons } from '../../components/airbnbEventIcons'
import { airbnbEventLabels } from '../../domain/labels'
import type { Property } from '../../domain/types'
import { formatDay, formatHour, isSameDay } from '../../lib/time'
import { useRelais } from '../../store/useRelais'

export function AirbnbFeed({ properties }: { properties: Property[] }) {
  const { state, dispatch } = useRelais()
  const nameOf = (propertyId: string) =>
    properties.find((property) => property.id === propertyId)?.name
  const events = state.airbnb.events
    .filter((event) => !event.seen && nameOf(event.propertyId))
    .toSorted((a, b) => Date.parse(b.at) - Date.parse(a.at))

  return (
    <section className="control-panel feed" aria-labelledby="feed-title">
      <div className="feed__header">
        <h2 id="feed-title">Activité Airbnb</h2>
        <p className="feed__source">Résumé par IA</p>
      </div>
      {events.length === 0 ? (
        <p className="feed__empty">
          Tout a été vu. Les prochains événements Airbnb arriveront ici.
        </p>
      ) : (
        <ol className="feed__list">
          {events.map((event) => {
            const Icon = airbnbEventIcons[event.kind]
            return (
              <li key={event.id} className={`feed__item feed__item--${event.kind}`}>
                <Icon size={16} aria-hidden="true" />
                <div className="feed__body">
                  <p className="feed__heading">
                    <span>{airbnbEventLabels[event.kind]}</span>
                    <time dateTime={event.at}>
                      {isSameDay(event.at, state.clock, 'Europe/Paris')
                        ? formatHour(event.at, 'Europe/Paris')
                        : `${formatDay(event.at, 'Europe/Paris')} à ${formatHour(event.at, 'Europe/Paris')}`}
                    </time>
                  </p>
                  <p className="feed__summary" title={event.summary}>
                    {event.summary}
                  </p>
                  <div className="feed__footer">
                    <p className="feed__property">{nameOf(event.propertyId)}</p>
                    <button
                      type="button"
                      className="feed__seen"
                      onClick={() => dispatch({ type: 'airbnb/mark-seen', eventId: event.id })}
                      aria-label={`Marquer comme vu : ${airbnbEventLabels[event.kind]}, ${nameOf(event.propertyId)}`}
                      title="Marquer comme vu"
                    >
                      <Check size={14} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
