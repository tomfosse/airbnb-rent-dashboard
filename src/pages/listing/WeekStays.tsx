import type { CSSProperties } from 'react'
import type { Booking, Property } from '../../domain/types'
import { addMinutes, dateInputValue, formatDay } from '../../lib/time'

const WEEK = 7
const DAY_MINUTES = 24 * 60

interface WeekStaysProps {
  property: Property
  stays: Booking[]
  now: string
}

export function WeekStays({ property, stays, now }: WeekStaysProps) {
  const timeZone = property.timeZone
  const days = Array.from({ length: WEEK }, (_, index) => addMinutes(now, index * DAY_MINUTES))
  const nights = days.map((day) => dateInputValue(day, timeZone))
  const weekday = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', timeZone })

  const bars = stays.flatMap((stay) => {
    const first = dateInputValue(stay.checkIn, timeZone)
    const last = dateInputValue(stay.checkOut, timeZone)
    const covered = nights.flatMap((night, index) =>
      first <= night && night < last ? [index] : [],
    )
    if (covered.length === 0) return []
    return [{ stay, start: covered[0], span: covered.length }]
  })

  return (
    <section className="listing-panel" aria-labelledby="week-title">
      <h2 id="week-title">Cette semaine</h2>
      <div className="week-stays">
        {days.map((day, index) => (
          <p key={day} className="week-stays__day" style={{ gridColumn: index + 1 }}>
            <span>{index === 0 ? 'Ce soir' : weekday.format(new Date(day)).replace('.', '')}</span>
            <small>{formatDay(day, timeZone).split(' ')[1]}</small>
          </p>
        ))}
        {days.map((day, index) => (
          <span
            key={`night-${day}`}
            className="week-stays__night"
            style={{ gridColumn: index + 1 }}
            aria-hidden="true"
          />
        ))}
        {bars.map(({ stay, start, span }) => (
          <p
            key={stay.id}
            className="week-stays__stay"
            style={{ '--start': start + 1, '--span': span } as CSSProperties}
            title={`${stay.guestName}, du ${formatDay(stay.checkIn, timeZone)} au ${formatDay(stay.checkOut, timeZone)}`}
          >
            <strong>{stay.guestName}</strong>
            <small>
              {stay.guests} {stay.guests === 1 ? 'voyageur' : 'voyageurs'}
            </small>
          </p>
        ))}
      </div>
      {bars.length === 0 && <p className="listing-panel__empty">Aucun séjour cette semaine.</p>}
    </section>
  )
}
