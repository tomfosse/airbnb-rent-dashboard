import { CalendarCheck, CircleCheck, CircleDashed, Timer, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { NoListings } from '../components/NoListings'
import { findProviderOverlaps } from '../domain/conflicts'
import { readinessLabels } from '../domain/readiness'
import type { Readiness } from '../domain/readiness'
import {
  addMinutes,
  dateInputValue,
  formatDay,
  formatDuration,
  formatHour,
  minutesBetween,
  toZonedIso,
} from '../lib/time'
import { buildRotationView, canManageProperty, rotationViews } from '../store/selectors'
import { useRelais } from '../store/useRelais'
import { PlanningList } from './planning/PlanningList'
import './PlanningPage.css'

const PARIS = 'Europe/Paris'
const DAY_MINUTES = 24 * 60
const DAYS = 7
const SHORT_TURNOVER_MINUTES = 5 * 60
const NAME_MIN_PERCENT = 7
const GUESTS_MIN_PERCENT = 15
const TURNOVER_EDGE_PERCENT = 5

const readinessIcons: Record<Readiness, typeof CircleCheck> = {
  ready: CircleCheck,
  at_risk: TriangleAlert,
  to_organize: CircleDashed,
  planned: CalendarCheck,
}

const clampPercent = (value: number) => Math.min(Math.max(value, 0), 100)

export function PlanningPage() {
  const { state, currentPerson } = useRelais()
  const weekStart = toZonedIso(dateInputValue(state.clock, PARIS), '00:00', PARIS)
  const weekMinutes = DAYS * DAY_MINUTES
  const days = Array.from({ length: DAYS }, (_, index) =>
    addMinutes(weekStart, index * DAY_MINUTES),
  )
  const properties = state.properties.filter((property) =>
    canManageProperty(currentPerson, property.id),
  )
  const percentOf = (iso: string) => (minutesBetween(weekStart, iso) / weekMinutes) * 100
  const nowPercent = clampPercent(percentOf(state.clock))
  const nameOf = (personId: string | null) =>
    state.people.find((person) => person.id === personId)?.name ?? 'Sans responsable'
  const overlaps = findProviderOverlaps(state.missions)
  const propertyOf = (rotationId: string) => {
    const rotation = state.rotations.find((turnover) => turnover.id === rotationId)
    return state.properties.find((property) => property.id === rotation?.propertyId)
  }

  if (properties.length === 0) {
    return (
      <section className="planning">
        <h1>Planning des sept prochains jours</h1>
        <NoListings />
      </section>
    )
  }

  return (
    <section className="planning">
      <header>
        <h1>Planning des sept prochains jours</h1>
      </header>

      <PlanningList
        views={rotationViews(state, currentPerson)}
        people={state.people}
        from={state.clock}
        until={addMinutes(weekStart, weekMinutes)}
      />

      <div
        className="planning__grid"
        role="table"
        aria-label="Séjours et préparations par logement"
      >
        <div className="planning__row planning__row--head" role="row">
          <span className="planning__property" role="columnheader">
            Logement
          </span>
          {days.map((day, index) => (
            <span key={day} className="planning__day" role="columnheader">
              {index === 0 ? 'Aujourd’hui' : formatDay(day, 'Europe/Paris')}
            </span>
          ))}
        </div>

        {properties.map((property) => {
          const timeZone = property.timeZone
          const stays = state.bookings
            .filter(
              (booking) =>
                booking.propertyId === property.id &&
                booking.status === 'confirmed' &&
                percentOf(booking.checkOut) > 0 &&
                percentOf(booking.checkIn) < 100,
            )
            .toSorted((a, b) => Date.parse(a.checkIn) - Date.parse(b.checkIn))
          const bookedNights = days.filter((day) => {
            const night = dateInputValue(day, timeZone)
            return stays.some(
              (stay) =>
                dateInputValue(stay.checkIn, timeZone) <= night &&
                night < dateInputValue(stay.checkOut, timeZone),
            )
          }).length
          const turnovers = state.rotations
            .filter((rotation) => rotation.propertyId === property.id)
            .flatMap((rotation) => {
              const view = buildRotationView(state, rotation)
              if (
                !view ||
                view.arrival.status !== 'confirmed' ||
                percentOf(view.arrival.checkIn) <= 0 ||
                percentOf(view.arrival.checkIn) > 100
              ) {
                return []
              }
              const start = view.departure?.checkOut ?? addMinutes(view.arrival.checkIn, -180)
              const gap = minutesBetween(start, view.arrival.checkIn)
              const center = (percentOf(start) + percentOf(view.arrival.checkIn)) / 2
              const status: Readiness = view.rotation.outcome ? 'ready' : view.readiness.status
              return [
                {
                  view,
                  status,
                  short: Boolean(view.departure) && gap <= SHORT_TURNOVER_MINUTES,
                  gap,
                  position: Math.min(
                    Math.max(center, TURNOVER_EDGE_PERCENT),
                    100 - TURNOVER_EDGE_PERCENT,
                  ),
                },
              ]
            })

          return (
            <div key={property.id} className="planning__row" role="row">
              <span className="planning__property" role="rowheader">
                <Link to={`/annonces/${property.id}`} className="planning__property-name">
                  {property.name}
                </Link>
                <small>
                  {bookedNights === 0
                    ? 'Aucune nuit réservée'
                    : `${bookedNights} ${bookedNights === 1 ? 'nuit réservée' : 'nuits réservées'} sur 7`}
                </small>
              </span>
              <div className="planning__track" role="cell">
                <span
                  className="planning__past"
                  style={{ width: `${nowPercent}%` }}
                  aria-hidden="true"
                />
                <div className="planning__lane">
                  {stays.map((stay) => {
                    const left = clampPercent(percentOf(stay.checkIn))
                    const width = clampPercent(percentOf(stay.checkOut)) - left
                    return (
                      <span
                        key={stay.id}
                        className="planning__stay"
                        style={{ left: `${left}%`, width: `${width}%` }}
                        title={`${stay.guestName}, ${stay.guests} voy., du ${formatDay(stay.checkIn, timeZone)} ${formatHour(stay.checkIn, timeZone)} au ${formatDay(stay.checkOut, timeZone)} ${formatHour(stay.checkOut, timeZone)}`}
                      >
                        <span className={width >= NAME_MIN_PERCENT ? undefined : 'visually-hidden'}>
                          {stay.guestName}
                        </span>
                        {width >= GUESTS_MIN_PERCENT && <small>{stay.guests} voy.</small>}
                      </span>
                    )
                  })}
                </div>
                <div className="planning__lane planning__lane--turnovers">
                  {turnovers.map(({ view, status, short, gap, position }) => {
                    const Icon = readinessIcons[status]
                    return (
                      <Link
                        key={view.rotation.id}
                        to={`/rotations/${view.rotation.id}`}
                        className={`planning__turnover planning__turnover--${status}`}
                        style={{ left: `${position}%` }}
                        title={view.missions
                          .map(
                            (mission) =>
                              `${mission.label} : ${nameOf(mission.assigneeId)}${mission.start ? `, ${formatHour(mission.start, timeZone)}` : ''}`,
                          )
                          .join('\n')}
                      >
                        <Icon size={12} aria-hidden="true" />
                        {view.rotation.outcome ? 'Terminée' : readinessLabels[status]}
                        <span className="visually-hidden">
                          , arrivée de {view.arrival.guestName} le{' '}
                          {formatDay(view.arrival.checkIn, timeZone)} à{' '}
                          {formatHour(view.arrival.checkIn, timeZone)}
                        </span>
                        {short && (
                          <span className="planning__gap">
                            <Timer size={12} aria-hidden="true" />
                            {formatDuration(gap)}
                          </span>
                        )}
                      </Link>
                    )
                  })}
                </div>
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
          Séjour, au nom du voyageur
        </li>
        {(['ready', 'planned', 'to_organize', 'at_risk'] as const).map((status) => (
          <li key={status}>
            <span className={`planning__swatch planning__swatch--${status}`} aria-hidden="true" />
            Préparation {readinessLabels[status].toLowerCase()}
          </li>
        ))}
        <li>
          <Timer size={14} aria-hidden="true" />
          Rotation de moins de 5 h
        </li>
      </ul>
    </section>
  )
}
