import { Link } from 'react-router-dom'
import { roleLabels } from '../../domain/labels'
import type { Mission, Property } from '../../domain/types'
import {
  dateInputValue,
  formatHour,
  isBefore,
  minutesBetween,
  timeInputValue,
  toZonedIso,
} from '../../lib/time'
import { useRelais } from '../../store/useRelais'

const TIME_ZONE = 'Europe/Paris'
const FIRST_HOUR = 8
const LAST_HOUR = 20
const BOARD_MINUTES = (LAST_HOUR - FIRST_HOUR) * 60
const HOUR_MARKS = [8, 10, 12, 14, 16, 18, 20]
const SHORT_MISSION_MINUTES = 40

type BlockState = 'done' | 'ongoing' | 'accepted' | 'proposed'

const stateLabels: Record<BlockState, string> = {
  done: 'terminée',
  ongoing: 'en cours',
  accepted: 'acceptée',
  proposed: 'proposée, en attente de réponse',
}

function boardPercent(iso: string) {
  const [hour, minute] = timeInputValue(iso, TIME_ZONE).split(':').map(Number)
  const minutes = (hour - FIRST_HOUR) * 60 + minute
  return Math.min(100, Math.max(0, (minutes / BOARD_MINUTES) * 100))
}

function blockState(mission: Mission, now: string): BlockState {
  if (mission.status === 'done') return 'done'
  if (mission.status === 'proposed') return 'proposed'
  if (!isBefore(now, mission.start!) && isBefore(now, mission.end!)) return 'ongoing'
  return 'accepted'
}

interface Block {
  rotationId: string
  labels: string[]
  start: string
  end: string
  status: BlockState
}

function blocksOf(missions: Mission[], now: string) {
  return missions.reduce<Block[]>((blocks, mission) => {
    const status = blockState(mission, now)
    const last = blocks.at(-1)
    if (
      last &&
      last.rotationId === mission.rotationId &&
      last.status === status &&
      !isBefore(last.end, mission.start!)
    ) {
      return [
        ...blocks.slice(0, -1),
        { ...last, labels: [...last.labels, mission.label], end: mission.end! },
      ]
    }
    return [
      ...blocks,
      {
        rotationId: mission.rotationId,
        labels: [mission.label],
        start: mission.start!,
        end: mission.end!,
        status,
      },
    ]
  }, [])
}

export function TeamDayBoard({ properties }: { properties: Property[] }) {
  const { state } = useRelais()
  const now = state.clock
  const today = dateInputValue(now, TIME_ZONE)
  const dayStart = toZonedIso(today, '00:00', TIME_ZONE)
  const dayEnd = toZonedIso(today, `${LAST_HOUR}:00`, TIME_ZONE)

  const propertyOf = (rotationId: string) => {
    const rotation = state.rotations.find((turnover) => turnover.id === rotationId)
    return properties.find((property) => property.id === rotation?.propertyId)
  }

  const missionsToday = state.missions.filter(
    (mission) =>
      mission.start &&
      mission.end &&
      isBefore(mission.start, dayEnd) &&
      isBefore(dayStart, mission.end),
  )
  const scheduled = missionsToday.filter(
    (mission) => mission.assigneeId && propertyOf(mission.rotationId),
  )
  const arrivalOf = (rotationId: string) => {
    const rotation = state.rotations.find((turnover) => turnover.id === rotationId)
    return state.bookings.find((booking) => booking.id === rotation?.arrivalId)
  }
  const deadlineOf = (mission: Mission) =>
    mission.due ?? mission.start ?? arrivalOf(mission.rotationId)?.checkIn
  const toAssign = state.missions.filter((mission) => {
    const deadline = deadlineOf(mission)
    return (
      !mission.assigneeId &&
      mission.status !== 'done' &&
      propertyOf(mission.rotationId) &&
      deadline &&
      dateInputValue(deadline, TIME_ZONE) === today
    )
  })

  const lanes = state.people
    .map((person) => ({
      person,
      missions: scheduled
        .filter((mission) => mission.assigneeId === person.id)
        .toSorted((a, b) => Date.parse(a.start!) - Date.parse(b.start!)),
    }))
    .filter((lane) => lane.missions.length > 0)
    .toSorted((a, b) => Date.parse(a.missions[0].start!) - Date.parse(b.missions[0].start!))

  const arrivals = state.bookings
    .filter(
      (booking) =>
        booking.status === 'confirmed' &&
        properties.some((property) => property.id === booking.propertyId) &&
        dateInputValue(booking.checkIn, TIME_ZONE) === today,
    )
    .toSorted((a, b) => Date.parse(a.checkIn) - Date.parse(b.checkIn))
  const arrivalGroups = new Map<string, typeof arrivals>()
  for (const booking of arrivals) {
    arrivalGroups.set(booking.checkIn, [...(arrivalGroups.get(booking.checkIn) ?? []), booking])
  }

  const nowPercent = boardPercent(now)
  const hourMarks = HOUR_MARKS.map((hour) => ({
    hour,
    percent: ((hour - FIRST_HOUR) / (LAST_HOUR - FIRST_HOUR)) * 100,
  })).filter(({ percent }) => Math.abs(percent - nowPercent) > 6)

  return (
    <section className="control-panel board" aria-labelledby="board-title">
      <div className="board__heading">
        <h2 id="board-title">Équipe aujourd’hui</h2>
        <p className="board__legend">
          <span className="board__key board__key--done">Terminée</span>
          <span className="board__key board__key--ongoing">En cours</span>
          <span className="board__key board__key--accepted">Prévue</span>
          <span className="board__key board__key--proposed">Proposée</span>
        </p>
      </div>
      <div className="board__grid">
        <div className="board__scale" aria-hidden="true">
          {hourMarks.map(({ hour, percent }) => (
            <span
              key={hour}
              className={
                hour === FIRST_HOUR
                  ? 'board__mark--first'
                  : hour === LAST_HOUR
                    ? 'board__mark--last'
                    : undefined
              }
              style={{ left: `${percent}%` }}
            >
              {hour} h
            </span>
          ))}
          <span className="board__now" style={{ left: `${nowPercent}%` }}>
            {formatHour(now, TIME_ZONE)}
          </span>
        </div>
        <ul className="board__lanes">
          <li className="board__lane board__lane--arrivals">
            <p className="board__person">Arrivées</p>
            <div className="board__track">
              <span className="board__past" style={{ width: `${nowPercent}%` }} />
              {[...arrivalGroups].map(([checkIn, group]) => (
                <span
                  key={checkIn}
                  className="board__arrival"
                  style={{ left: `${boardPercent(checkIn)}%` }}
                  title={group
                    .map((booking) => properties.find((p) => p.id === booking.propertyId)?.name)
                    .join(', ')}
                >
                  {formatHour(checkIn, TIME_ZONE)}
                  {group.length > 1 && <span className="board__count">×{group.length}</span>}
                </span>
              ))}
            </div>
          </li>
          {lanes.map(({ person, missions }) => (
            <li key={person.id} className="board__lane">
              <p className="board__person">
                {person.name}
                <span>{roleLabels[person.role]}</span>
              </p>
              <div className="board__track">
                <span className="board__past" style={{ width: `${nowPercent}%` }} />
                {blocksOf(missions, now).map((block) => {
                  const left = boardPercent(block.start)
                  const width = Math.max(boardPercent(block.end) - left, 1)
                  const property = propertyOf(block.rotationId)!
                  const short = minutesBetween(block.start, block.end) < SHORT_MISSION_MINUTES
                  const labels = block.labels.join(' et ')
                  return (
                    <Link
                      key={`${block.rotationId}-${block.start}`}
                      to={`/rotations/${block.rotationId}`}
                      className={`board__block board__block--${block.status}${short ? ' board__block--short' : ''}`}
                      style={{ left: `${left}%`, width: `${width}%` }}
                      aria-label={`${labels}, ${property.name}, ${formatHour(block.start, TIME_ZONE)} – ${formatHour(block.end, TIME_ZONE)}, ${stateLabels[block.status]}`}
                      title={`${labels}, ${property.name}`}
                    >
                      {!short && <span className="board__block-text">{property.name}</span>}
                    </Link>
                  )
                })}
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="board__unassigned">
        <h3>À attribuer</h3>
        {toAssign.length === 0 ? (
          <p className="board__empty">Toutes les interventions du jour ont quelqu’un.</p>
        ) : (
          <ul>
            {toAssign.map((mission) => (
              <li key={mission.id}>
                <Link to={`/rotations/${mission.rotationId}`}>
                  {mission.label}, {propertyOf(mission.rotationId)!.name}
                </Link>
                <span>
                  {mission.start
                    ? `${formatHour(mission.start, TIME_ZONE)} – ${formatHour(mission.end!, TIME_ZONE)}`
                    : `avant ${formatHour(deadlineOf(mission)!, TIME_ZONE)}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
