import { CircleDashed, Timer, TriangleAlert } from 'lucide-react'
import type { CSSProperties } from 'react'
import { DEMO_DAY } from '../data/demo'
import { findProviderOverlaps } from '../domain/conflicts'
import { missionStatusLabels } from '../domain/labels'
import type { Booking } from '../domain/types'
import { addMinutes, formatDay, formatDuration, formatHour, minutesBetween } from '../lib/time'
import { canManageProperty } from '../store/selectors'
import { useRelais } from '../store/useRelais'
import './PlanningPage.css'

const DAY_MINUTES = 24 * 60
const DAYS = 7
const SHORT_TURNOVER_MINUTES = 5 * 60
const DAY_HEIGHT = 216
const MIN_LABEL_HEIGHT = 40

const clampPercent = (value: number) => Math.min(Math.max(value, 0), 100)

function shortTurnovers(stays: Booking[]) {
  const ordered = stays.toSorted((a, b) => Date.parse(a.checkIn) - Date.parse(b.checkIn))
  return ordered.slice(1).flatMap((next, index) => {
    const previous = ordered[index]
    const gap = minutesBetween(previous.checkOut, next.checkIn)
    return gap >= 0 && gap <= SHORT_TURNOVER_MINUTES ? [{ previous, next, gap }] : []
  })
}

export function PlanningPage() {
  const { state, currentPerson } = useRelais()
  const weekStart = `${DEMO_DAY}T00:00:00+02:00`
  const weekMinutes = DAYS * DAY_MINUTES
  const days = Array.from({ length: DAYS }, (_, index) =>
    addMinutes(weekStart, index * DAY_MINUTES),
  )
  const properties = state.properties.filter((property) =>
    canManageProperty(currentPerson, property.id),
  )
  const percentOf = (iso: string) => (minutesBetween(weekStart, iso) / weekMinutes) * 100
  const heightOf = (from: string, to: string) =>
    ((clampPercent(percentOf(to)) - clampPercent(percentOf(from))) / 100) * DAYS * DAY_HEIGHT
  const nowPercent = clampPercent(percentOf(state.clock))
  const nameOf = (personId: string | null) =>
    state.people.find((person) => person.id === personId)?.name ?? 'Sans responsable'
  const overlaps = findProviderOverlaps(state.missions)
  const conflictingIds = new Set(overlaps.flatMap(({ first, second }) => [first.id, second.id]))
  const incompleteArrivalsOf = (propertyId: string) =>
    state.rotations
      .filter((rotation) => rotation.propertyId === propertyId && !rotation.outcome)
      .filter((rotation) =>
        state.missions.some(
          (mission) =>
            mission.rotationId === rotation.id &&
            mission.required &&
            mission.status !== 'done' &&
            (!mission.start || !mission.assigneeId),
        ),
      )
      .map((rotation) => state.bookings.find((booking) => booking.id === rotation.arrivalId))
      .filter((booking): booking is Booking => booking?.status === 'confirmed')
  const propertyOf = (rotationId: string) => {
    const rotation = state.rotations.find((turnover) => turnover.id === rotationId)
    return state.properties.find((property) => property.id === rotation?.propertyId)
  }

  return (
    <section className="planning">
      <header>
        <h1>Planning des sept prochains jours</h1>
      </header>

      <div className="planning__scroller">
        <div
          className="planning__grid"
          style={
            { '--columns': properties.length, '--day-height': `${DAY_HEIGHT}px` } as CSSProperties
          }
        >
          <span className="planning__corner" aria-hidden="true" />
          {properties.map((property) => {
            const incomplete = incompleteArrivalsOf(property.id)
            return (
              <h2 key={property.id} className="planning__property">
                {property.name}
                {incomplete.length > 0 && (
                  <span
                    className="planning__incomplete"
                    title={incomplete
                      .map((booking) => formatDay(booking.checkIn, property.timeZone))
                      .join(', ')}
                  >
                    <CircleDashed size={12} aria-hidden="true" />
                    {incomplete.length === 1 ? '1 à compléter' : `${incomplete.length} à compléter`}
                  </span>
                )}
              </h2>
            )
          })}

          <div className="planning__days" aria-hidden="true">
            {days.map((day, index) => (
              <span key={day} className="planning__day" style={{ top: index * DAY_HEIGHT }}>
                {formatDay(day, 'Europe/Paris')}
                <small style={{ top: DAY_HEIGHT / 2 }}>12 h</small>
              </span>
            ))}
            <span className="planning__now" style={{ top: `${nowPercent}%` }}>
              {formatHour(state.clock, 'Europe/Paris')}
            </span>
          </div>

          {properties.map((property) => {
            const timeZone = property.timeZone
            const stays = state.bookings.filter(
              (booking) => booking.propertyId === property.id && booking.status === 'confirmed',
            )
            const rotationIds = state.rotations
              .filter((rotation) => rotation.propertyId === property.id)
              .map((rotation) => rotation.id)
            const incompleteIds = new Set(
              incompleteArrivalsOf(property.id).map((booking) => booking.id),
            )
            const missions = state.missions.filter(
              (mission) =>
                rotationIds.includes(mission.rotationId) &&
                mission.start &&
                mission.end &&
                percentOf(mission.end) > 0 &&
                percentOf(mission.start) < 100,
            )

            return (
              <ul
                key={property.id}
                className="planning__column"
                aria-label={`Séjours et interventions, ${property.name}`}
              >
                <li
                  className="planning__past"
                  style={{ height: `${nowPercent}%` }}
                  aria-hidden="true"
                />
                {stays
                  .filter((stay) => percentOf(stay.checkOut) > 0 && percentOf(stay.checkIn) < 100)
                  .map((stay) => {
                    const top = clampPercent(percentOf(stay.checkIn))
                    const bottom = clampPercent(percentOf(stay.checkOut))
                    const incomplete = incompleteIds.has(stay.id)
                    const labelled = heightOf(stay.checkIn, stay.checkOut) >= MIN_LABEL_HEIGHT
                    return (
                      <li
                        key={stay.id}
                        className={`planning__stay${incomplete ? ' planning__stay--incomplete' : ''}`}
                        style={{ top: `${top}%`, height: `${bottom - top}%` }}
                        title={`${stay.id}, du ${formatDay(stay.checkIn, timeZone)} ${formatHour(stay.checkIn, timeZone)} au ${formatDay(stay.checkOut, timeZone)} ${formatHour(stay.checkOut, timeZone)}`}
                      >
                        <span className={labelled ? undefined : 'visually-hidden'}>
                          {stay.id}
                          <small>
                            {stay.guests} voy.{incomplete && ', à compléter'}
                          </small>
                        </span>
                      </li>
                    )
                  })}
                {missions.map((mission) => (
                  <li
                    key={mission.id}
                    className={`planning__mission planning__mission--${mission.status}${conflictingIds.has(mission.id) ? ' planning__mission--conflict' : ''}`}
                    style={{
                      top: `${clampPercent(percentOf(mission.start!))}%`,
                      height: `${clampPercent(percentOf(mission.end!)) - clampPercent(percentOf(mission.start!))}%`,
                    }}
                    title={`${mission.label}, ${nameOf(mission.assigneeId)}, ${formatHour(mission.start!, timeZone)} – ${formatHour(mission.end!, timeZone)}, ${missionStatusLabels[mission.status]}`}
                  >
                    <span className="visually-hidden">
                      {mission.label}, {nameOf(mission.assigneeId)},{' '}
                      {formatDay(mission.start!, timeZone)} {formatHour(mission.start!, timeZone)}
                      {conflictingIds.has(mission.id) && ', chevauche un autre créneau'}
                    </span>
                  </li>
                ))}
                {shortTurnovers(stays)
                  .filter(
                    ({ previous, next }) =>
                      percentOf(next.checkIn) > 0 && percentOf(previous.checkOut) < 100,
                  )
                  .map(({ previous, next, gap }) => (
                    <li
                      key={previous.id}
                      className="planning__turnover"
                      style={{
                        top: `${(clampPercent(percentOf(previous.checkOut)) + clampPercent(percentOf(next.checkIn))) / 2}%`,
                      }}
                      title={`Rotation courte de ${formatDuration(gap)}`}
                    >
                      <Timer size={12} aria-hidden="true" />
                      <span className="visually-hidden">Rotation courte de </span>
                      {formatDuration(gap)}
                    </li>
                  ))}
              </ul>
            )
          })}
        </div>
      </div>

      {overlaps.length > 0 && (
        <section className="planning__conflicts" aria-labelledby="conflicts-title">
          <h2 id="conflicts-title">
            <TriangleAlert size={18} aria-hidden="true" />
            Créneaux qui se chevauchent
          </h2>
          <ul>
            {overlaps.map(({ assigneeId, first, second }) => {
              const firstProperty = propertyOf(first.rotationId)
              const secondProperty = propertyOf(second.rotationId)
              const timeZone = firstProperty?.timeZone ?? 'Europe/Paris'
              return (
                <li key={`${first.id}-${second.id}`}>
                  <strong>{nameOf(assigneeId)}</strong>, {formatDay(first.start!, timeZone)} :{' '}
                  {firstProperty?.name} {formatHour(first.start!, timeZone)} –{' '}
                  {formatHour(first.end!, timeZone)} et {secondProperty?.name}{' '}
                  {formatHour(second.start!, timeZone)} – {formatHour(second.end!, timeZone)}
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <ul className="planning__legend">
        <li>
          <span className="planning__swatch planning__swatch--stay" aria-hidden="true" />
          Séjour
        </li>
        <li>
          <span className="planning__swatch planning__swatch--accepted" aria-hidden="true" />
          Intervention confirmée
        </li>
        <li>
          <span className="planning__swatch planning__swatch--proposed" aria-hidden="true" />
          En attente de confirmation
        </li>
        <li>
          <span className="planning__swatch planning__swatch--conflict" aria-hidden="true" />
          Créneau en conflit
        </li>
        <li>
          <span className="planning__swatch planning__swatch--incomplete" aria-hidden="true" />
          Arrivée au planning incomplet
        </li>
      </ul>
    </section>
  )
}
