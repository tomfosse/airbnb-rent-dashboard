import { Link } from 'react-router-dom'
import { roleLabels } from '../../domain/labels'
import type { Mission, Property, StepKind } from '../../domain/types'
import type { CSSProperties } from 'react'
import { dateInputValue, formatHour, isBefore, timeInputValue, toZonedIso } from '../../lib/time'
import { useRelais } from '../../store/useRelais'

const TIME_ZONE = 'Europe/Paris'
const FIRST_HOUR = 8
const LAST_HOUR = 20
const HOUR_HEIGHT = 64
const BOARD_HEIGHT = (LAST_HOUR - FIRST_HOUR) * HOUR_HEIGHT
const MIN_BLOCK_HEIGHT = 42
const HOURS = Array.from({ length: LAST_HOUR - FIRST_HOUR }, (_, index) => FIRST_HOUR + index)

type BlockState = 'done' | 'ongoing' | 'accepted' | 'proposed'

const shortLabels: Record<StepKind, string> = {
  cleaning: 'Ménage',
  inspection: 'Contrôle',
  access: 'Accès',
  linen: 'Linge',
  baby_bed: 'Lit bébé',
  maintenance: 'Réparation',
}

const stateLabels: Record<BlockState, string> = {
  done: 'terminée',
  ongoing: 'en cours',
  accepted: 'acceptée',
  proposed: 'proposée, en attente de réponse',
}

function boardOffset(iso: string) {
  const [hour, minute] = timeInputValue(iso, TIME_ZONE).split(':').map(Number)
  const minutes = (hour - FIRST_HOUR) * 60 + minute
  return Math.min(BOARD_HEIGHT, Math.max(0, (minutes / 60) * HOUR_HEIGHT))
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
  kinds: StepKind[]
  start: string
  end: string
  status: BlockState
}

function placeBlocks(blocks: Block[]) {
  let cursor = 0
  return blocks.map((block) => {
    const top = Math.max(boardOffset(block.start), cursor)
    const height = Math.max(boardOffset(block.end) - top, MIN_BLOCK_HEIGHT)
    cursor = top + height
    return { block, top, height }
  })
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
        {
          ...last,
          labels: [...last.labels, mission.label],
          kinds: [...last.kinds, mission.kind],
          end: mission.end!,
        },
      ]
    }
    return [
      ...blocks,
      {
        rotationId: mission.rotationId,
        labels: [mission.label],
        kinds: [mission.kind],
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

  const nowOffset = boardOffset(now)
  const nameOf = (propertyId: string) =>
    properties.find((property) => property.id === propertyId)?.name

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
      <div className="board__scroller">
        <div
          className="board__grid"
          style={
            {
              '--lanes': lanes.length,
              '--hour-height': `${HOUR_HEIGHT}px`,
              '--board-height': `${BOARD_HEIGHT}px`,
            } as CSSProperties
          }
        >
          <span aria-hidden="true" />
          <h3 className="board__person">Arrivées</h3>
          {lanes.map(({ person, missions }) => (
            <h3 key={person.id} className="board__person">
              {person.name}
              <span>
                {roleLabels[person.role]},{' '}
                {missions.length === 1 ? '1 intervention' : `${missions.length} interventions`}
              </span>
            </h3>
          ))}

          <div className="board__hours" aria-hidden="true">
            {HOURS.filter(
              (hour) => Math.abs((hour - FIRST_HOUR) * HOUR_HEIGHT - nowOffset) > 14,
            ).map((hour) => (
              <span key={hour} style={{ top: (hour - FIRST_HOUR) * HOUR_HEIGHT }}>
                {hour} h
              </span>
            ))}
            <span className="board__now" style={{ top: nowOffset }}>
              {formatHour(now, TIME_ZONE)}
            </span>
          </div>

          <ul className="board__column" aria-label="Arrivées du jour">
            <li className="board__past" style={{ height: nowOffset }} aria-hidden="true" />
            {[...arrivalGroups].map(([checkIn, group]) => (
              <li key={checkIn} className="board__arrival" style={{ top: boardOffset(checkIn) }}>
                <strong>{formatHour(checkIn, TIME_ZONE)}</strong>
                {group.map((booking) => (
                  <span key={booking.id}>{nameOf(booking.propertyId)}</span>
                ))}
              </li>
            ))}
          </ul>

          {lanes.map(({ person, missions }) => (
            <ul
              key={person.id}
              className="board__column"
              aria-label={`Interventions de ${person.name}`}
            >
              <li className="board__past" style={{ height: nowOffset }} aria-hidden="true" />
              {placeBlocks(blocksOf(missions, now)).map(({ block, top, height }) => {
                const property = propertyOf(block.rotationId)!
                const labels = block.labels.join(' et ')
                const hours = `${formatHour(block.start, TIME_ZONE)} – ${formatHour(block.end, TIME_ZONE)}`
                const tall = height >= 60
                return (
                  <li
                    key={`${block.rotationId}-${block.start}`}
                    className="board__slot"
                    style={{ top, height }}
                  >
                    <Link
                      to={`/rotations/${block.rotationId}`}
                      className={`board__block board__block--${block.status}`}
                      aria-label={`${labels}, ${property.name}, ${hours}, ${stateLabels[block.status]}`}
                      title={`${labels}, ${property.name}, ${hours}`}
                    >
                      <span
                        className={`board__block-title${tall ? ' board__block-title--full' : ''}`}
                      >
                        {tall ? labels : block.kinds.map((kind) => shortLabels[kind]).join(' et ')}
                      </span>
                      <span className="board__block-place">{property.name}</span>
                      {tall && <span className="board__block-hours">{hours}</span>}
                    </Link>
                  </li>
                )
              })}
            </ul>
          ))}
        </div>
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
