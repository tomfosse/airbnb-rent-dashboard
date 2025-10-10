import type { HistoryEvent, Person } from '../../domain/types'
import { formatDay, formatHour } from '../../lib/time'

interface HistoryLogProps {
  events: HistoryEvent[]
  people: Person[]
  timeZone: string
}

export function HistoryLog({ events, people, timeZone }: HistoryLogProps) {
  const newestFirst = [...events].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
  const nameOf = (personId: string) =>
    people.find((person) => person.id === personId)?.name ?? 'Personne inconnue'

  return (
    <section className="rotation__panel history-log" aria-labelledby="history-title">
      <h2 id="history-title">Historique</h2>
      {newestFirst.length === 0 ? (
        <p className="history-log__empty">Aucune action enregistrée pour cette rotation.</p>
      ) : (
        <ol>
          {newestFirst.map((event) => (
            <li key={event.id}>
              <time dateTime={event.at} className="tabular">
                {formatDay(event.at, timeZone)} · {formatHour(event.at, timeZone)}
              </time>
              <p>{event.summary}</p>
              {(event.before || event.after) && (
                <p className="history-log__change">
                  {event.before && <del>{event.before}</del>}
                  {event.before && event.after && ' → '}
                  {event.after && <ins>{event.after}</ins>}
                </p>
              )}
              <p className="history-log__author">Par {nameOf(event.actorId)}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
