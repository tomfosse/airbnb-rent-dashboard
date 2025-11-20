import { CircleDashed, Timer, TriangleAlert } from 'lucide-react'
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
const MIN_LABEL_PERCENT = 9

const clampPercent = (value: number) => Math.min(Math.max(value, 0), 100)

function shortTurnovers(stays: Booking[]) {
  const ordered = [...stays].sort((a, b) => Date.parse(a.checkIn) - Date.parse(b.checkIn))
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
  const gapLabelPosition = (from: string, to: string) =>
    Math.min(Math.max((percentOf(from) + percentOf(to)) / 2, 8), 92)
  const nameOf = (personId: string | null) =>
    state.people.find((person) => person.id === personId)?.name ?? 'Sans responsable'
  const overlaps = findProviderOverlaps(state.missions)
  const conflictingIds = new Set(overlaps.flatMap(({ first, second }) => [first.id, second.id]))
  const propertyOf = (rotationId: string) => {
    const rotation = state.rotations.find((turnover) => turnover.id === rotationId)
    return state.properties.find((property) => property.id === rotation?.propertyId)
  }

  return (
    <section className="planning">
      <header>
        <h1>Planning des sept prochains jours</h1>
      </header>

      <div
        className="planning__grid"
        role="table"
        aria-label="Séjours et interventions par logement"
      >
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
          const timeZone = property.timeZone
          const stays = state.bookings.filter(
            (booking) => booking.propertyId === property.id && booking.status === 'confirmed',
          )
          const rotationIds = state.rotations
            .filter((rotation) => rotation.propertyId === property.id)
            .map((rotation) => rotation.id)
          const incompleteArrivals = state.rotations
            .filter((rotation) => rotation.propertyId === property.id && !rotation.outcome)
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
          const missions = state.missions.filter(
            (mission) =>
              rotationIds.includes(mission.rotationId) &&
              mission.start &&
              mission.end &&
              percentOf(mission.end) > 0 &&
              percentOf(mission.start) < 100,
          )

          return (
            <div key={property.id} className="planning__row" role="row">
              <span className="planning__property" role="rowheader">
                {property.name}
                {incompleteArrivals.map((booking) => (
                  <span key={booking.id} className="planning__incomplete">
                    <CircleDashed size={12} aria-hidden="true" />
                    Planning incomplet le {formatDay(booking.checkIn, timeZone)}
                  </span>
                ))}
              </span>
              <div className="planning__track" role="cell">
                {stays
                  .filter((stay) => percentOf(stay.checkOut) > 0 && percentOf(stay.checkIn) < 100)
                  .map((stay) => {
                    const left = clampPercent(percentOf(stay.checkIn))
                    const right = clampPercent(percentOf(stay.checkOut))
                    return (
                      <span
                        key={stay.id}
                        className="planning__stay"
                        style={{ left: `${left}%`, width: `${right - left}%` }}
                        title={`${stay.id}, du ${formatDay(stay.checkIn, timeZone)} ${formatHour(stay.checkIn, timeZone)} au ${formatDay(stay.checkOut, timeZone)} ${formatHour(stay.checkOut, timeZone)}`}
                      >
                        {right - left >= MIN_LABEL_PERCENT ? (
                          `${stay.id}, ${stay.guests} voy.`
                        ) : (
                          <span className="visually-hidden">{stay.id}</span>
                        )}
                      </span>
                    )
                  })}
                {missions.map((mission) => (
                  <span
                    key={mission.id}
                    className={`planning__mission planning__mission--${mission.status}${conflictingIds.has(mission.id) ? ' planning__mission--conflict' : ''}`}
                    style={{
                      left: `${percentOf(mission.start!)}%`,
                      width: `${percentOf(mission.end!) - percentOf(mission.start!)}%`,
                    }}
                    title={`${mission.label}, ${nameOf(mission.assigneeId)}, ${formatHour(mission.start!, timeZone)} – ${formatHour(mission.end!, timeZone)}, ${missionStatusLabels[mission.status]}`}
                  >
                    <span className="visually-hidden">
                      {mission.label}, {nameOf(mission.assigneeId)},{' '}
                      {formatDay(mission.start!, timeZone)} {formatHour(mission.start!, timeZone)}
                      {conflictingIds.has(mission.id) && ', chevauche un autre créneau'}
                    </span>
                  </span>
                ))}
                {shortTurnovers(stays)
                  .filter(
                    ({ previous, next }) =>
                      percentOf(next.checkIn) > 0 && percentOf(previous.checkOut) < 100,
                  )
                  .map(({ previous, next, gap }) => (
                    <span
                      key={previous.id}
                      className="planning__turnover"
                      style={{
                        left: `${gapLabelPosition(previous.checkOut, next.checkIn)}%`,
                      }}
                    >
                      <Timer size={12} aria-hidden="true" />
                      Rotation courte de {formatDuration(gap)}
                    </span>
                  ))}
              </div>
            </div>
          )
        })}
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
      </ul>
    </section>
  )
}
