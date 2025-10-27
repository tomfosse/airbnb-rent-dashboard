import { addMinutes, formatDay } from '../lib/time'
import { canManageProperty } from '../store/selectors'
import { useRelais } from '../store/useRelais'
import { DEMO_DAY } from '../data/demo'
import './PlanningPage.css'

const DAY_MINUTES = 24 * 60
const DAYS = 7

export function PlanningPage() {
  const { state, currentPerson } = useRelais()
  const weekStart = `${DEMO_DAY}T00:00:00+02:00`
  const days = Array.from({ length: DAYS }, (_, index) =>
    addMinutes(weekStart, index * DAY_MINUTES),
  )
  const properties = state.properties.filter((property) =>
    canManageProperty(currentPerson, property.id),
  )
  const dayIndex = (iso: string) =>
    Math.floor((Date.parse(iso) - Date.parse(weekStart)) / (DAY_MINUTES * 60_000))

  return (
    <section className="planning">
      <header>
        <h1>Planning des sept prochains jours</h1>
      </header>

      <div className="planning__grid" role="table" aria-label="Séjours par logement">
        <div className="planning__row planning__row--head" role="row">
          <span className="planning__property" role="columnheader">
            Logement
          </span>
          {days.map((day) => (
            <span key={day} className="planning__day" role="columnheader">
              {formatDay(day, 'Europe/Paris')}
            </span>
          ))}
        </div>

        {properties.map((property) => {
          const stays = state.bookings.filter(
            (booking) => booking.propertyId === property.id && booking.status === 'confirmed',
          )
          return (
            <div key={property.id} className="planning__row" role="row">
              <span className="planning__property" role="rowheader">
                {property.name}
              </span>
              <div className="planning__track" role="cell">
                {stays.map((stay) => {
                  const start = dayIndex(stay.checkIn)
                  const nights = dayIndex(stay.checkOut) - start
                  return (
                    <span
                      key={stay.id}
                      className="planning__stay"
                      style={{
                        left: `${(start / DAYS) * 100}%`,
                        width: `${(nights / DAYS) * 100}%`,
                      }}
                    >
                      {stay.id}
                    </span>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
