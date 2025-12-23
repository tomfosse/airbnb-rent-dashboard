import type {
  AirbnbEvent,
  Booking,
  HandoffNote,
  HistoryEvent,
  Incident,
  Mission,
  Person,
  Property,
  RelaisState,
  Rotation,
} from '../src/domain/types'
import type { Queryable } from './db'

type Row = Record<string, unknown>

const iso = (value: unknown) => (value == null ? null : new Date(value as string).toISOString())
const isoRequired = (value: unknown) => new Date(value as string).toISOString()
const text = (value: unknown) => (value == null ? null : String(value))

interface TableMapping<Entity> {
  table: string
  columns: string[]
  toRow: (entity: Entity) => unknown[]
  idOf: (entity: Entity) => string
}

function bookingRow(booking: Booking, pending: boolean) {
  return [
    booking.id,
    booking.airbnbCode,
    booking.propertyId,
    booking.guestName,
    booking.guests,
    booking.checkIn,
    booking.checkOut,
    booking.status,
    pending,
  ]
}

const bookingColumns = [
  'id',
  'airbnb_code',
  'property_id',
  'guest_name',
  'guests',
  'check_in',
  'check_out',
  'status',
  'pending',
]

const rotations: TableMapping<Rotation> = {
  table: 'rotations',
  columns: [
    'id',
    'property_id',
    'arrival_id',
    'departure_id',
    'ready_at',
    'delay_minutes',
    'delay_cause',
  ],
  idOf: (rotation) => rotation.id,
  toRow: (rotation) => [
    rotation.id,
    rotation.propertyId,
    rotation.arrivalId,
    rotation.departureId ?? null,
    rotation.outcome?.readyAt ?? null,
    rotation.outcome?.delayMinutes ?? null,
    rotation.outcome?.cause ?? null,
  ],
}

const missions: TableMapping<Mission> = {
  table: 'missions',
  columns: [
    'id',
    'rotation_id',
    'kind',
    'label',
    'required',
    'position',
    'assignee_id',
    'starts_at',
    'ends_at',
    'due_at',
    'status',
    'instructions',
    'needs_review',
    'done_at',
  ],
  idOf: (mission) => mission.id,
  toRow: (mission) => [
    mission.id,
    mission.rotationId,
    mission.kind,
    mission.label,
    mission.required,
    mission.order,
    mission.assigneeId,
    mission.start,
    mission.end,
    mission.due,
    mission.status,
    mission.instructions,
    mission.needsReview ?? false,
    mission.doneAt ?? null,
  ],
}

const incidents: TableMapping<Incident> = {
  table: 'incidents',
  columns: [
    'id',
    'rotation_id',
    'kind',
    'note',
    'blocking',
    'owner_id',
    'reported_by',
    'reported_at',
    'closed_at',
    'closed_by',
  ],
  idOf: (incident) => incident.id,
  toRow: (incident) => [
    incident.id,
    incident.rotationId,
    incident.kind,
    incident.note,
    incident.blocking,
    incident.ownerId,
    incident.reportedBy,
    incident.reportedAt,
    incident.closedAt,
    incident.closedBy,
  ],
}

const historyEvents: TableMapping<HistoryEvent> = {
  table: 'history_events',
  columns: ['id', 'rotation_id', 'action', 'actor_id', 'at', 'summary', 'before', 'after'],
  idOf: (event) => event.id,
  toRow: (event) => [
    event.id,
    event.rotationId,
    event.action,
    event.actorId,
    event.at,
    event.summary,
    event.before ?? null,
    event.after ?? null,
  ],
}

const handoffNotes: TableMapping<HandoffNote> = {
  table: 'handoff_notes',
  columns: ['id', 'author_id', 'at', 'text'],
  idOf: (note) => note.id,
  toRow: (note) => [note.id, note.authorId, note.at, note.text],
}

const airbnbEventColumns = [
  'id',
  'kind',
  'at',
  'property_id',
  'booking_id',
  'summary',
  'seen',
  'pending',
]

function airbnbEventRow(event: AirbnbEvent, pending: boolean) {
  return [
    event.id,
    event.kind,
    event.at,
    event.propertyId,
    event.bookingId,
    event.summary,
    event.seen ?? false,
    pending,
  ]
}

async function upsert(db: Queryable, table: string, columns: string[], rows: unknown[][]) {
  if (rows.length === 0) return
  const updates = columns
    .filter((column) => column !== 'id')
    .map((column) => `${column} = excluded.${column}`)
    .join(', ')
  for (const values of rows) {
    const placeholders = values.map((_, index) => `$${index + 1}`).join(', ')
    await db.query(
      `insert into ${table} (${columns.join(', ')}) values (${placeholders})
       on conflict (id) do update set ${updates}`,
      values,
    )
  }
}

function changedRows<Entity>(
  mapping: Pick<TableMapping<Entity>, 'idOf'>,
  before: Entity[],
  after: Entity[],
  toRow: (entity: Entity) => unknown[],
) {
  const previous = new Map(before.map((entity) => [mapping.idOf(entity), JSON.stringify(entity)]))
  return after
    .filter((entity) => previous.get(mapping.idOf(entity)) !== JSON.stringify(entity))
    .map(toRow)
}

async function saveTable<Entity>(
  db: Queryable,
  mapping: TableMapping<Entity>,
  before: Entity[],
  after: Entity[],
) {
  await upsert(
    db,
    mapping.table,
    mapping.columns,
    changedRows(mapping, before, after, mapping.toRow),
  )
}

export async function saveChanges(db: Queryable, before: RelaisState, after: RelaisState) {
  const bookingKey = { idOf: (booking: Booking) => booking.id }
  await upsert(db, 'bookings', bookingColumns, [
    ...changedRows(bookingKey, before.bookings, after.bookings, (booking) =>
      bookingRow(booking, false),
    ),
    ...changedRows(
      bookingKey,
      before.airbnb.pending.bookings,
      after.airbnb.pending.bookings,
      (booking) => bookingRow(booking, true),
    ),
  ])
  await saveTable(db, rotations, before.rotations, after.rotations)
  await saveTable(db, missions, before.missions, after.missions)
  await saveTable(db, incidents, before.incidents, after.incidents)
  await saveTable(db, historyEvents, before.history, after.history)
  await saveTable(db, handoffNotes, before.handoffNotes, after.handoffNotes)

  const eventKey = { idOf: (event: AirbnbEvent) => event.id }
  await upsert(db, 'airbnb_events', airbnbEventColumns, [
    ...changedRows(eventKey, before.airbnb.events, after.airbnb.events, (event) =>
      airbnbEventRow(event, false),
    ),
    ...changedRows(eventKey, before.airbnb.pending.events, after.airbnb.pending.events, (event) =>
      airbnbEventRow(event, true),
    ),
  ])
  if (after.airbnb.lastSyncAt && after.airbnb.lastSyncAt !== before.airbnb.lastSyncAt) {
    await setSetting(db, 'airbnb_last_sync_at', after.airbnb.lastSyncAt)
  }
}

export async function importState(db: Queryable, state: RelaisState) {
  for (const [position, person] of state.people.entries()) {
    await db.query(
      `insert into people (id, name, role, phone, position) values ($1, $2, $3, $4, $5)
       on conflict (id) do update set name = excluded.name, role = excluded.role,
         phone = excluded.phone, position = excluded.position`,
      [person.id, person.name, person.role, person.phone, position],
    )
  }
  for (const [position, property] of state.properties.entries()) {
    await db.query(
      `insert into properties (id, name, address, time_zone, airbnb_listing_id, nightly_rate,
         capacity, bedrooms, surface, check_in_from, check_out_before, access, wifi_network,
         wifi_password, photo_url, position)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
       on conflict (id) do nothing`,
      [
        property.id,
        property.name,
        property.address,
        property.timeZone,
        property.airbnbListingId,
        property.nightlyRate,
        property.capacity,
        property.bedrooms,
        property.surface,
        property.checkInFrom,
        property.checkOutBefore,
        property.access,
        property.wifi.network,
        property.wifi.password,
        property.photoUrl,
        position,
      ],
    )
    for (const [index, step] of property.steps.entries()) {
      await db.query(
        `insert into property_steps (property_id, position, kind, label, required, duration_minutes)
         values ($1, $2, $3, $4, $5, $6) on conflict do nothing`,
        [property.id, index, step.kind, step.label, step.required, step.durationMinutes],
      )
    }
  }
  for (const person of state.people) {
    for (const propertyId of person.propertyIds) {
      await db.query(
        'insert into person_properties (person_id, property_id) values ($1, $2) on conflict do nothing',
        [person.id, propertyId],
      )
    }
  }
  const empty: RelaisState = {
    ...state,
    bookings: [],
    rotations: [],
    missions: [],
    incidents: [],
    history: [],
    handoffNotes: [],
    airbnb: { lastSyncAt: null, events: [], pending: { events: [], bookings: [] } },
  }
  await saveChanges(db, empty, state)
  await setSetting(db, 'clock', state.clock)
}

export async function getSetting(db: Queryable, key: string) {
  const { rows } = await db.query<{ value: string }>('select value from settings where key = $1', [
    key,
  ])
  return rows[0]?.value ?? null
}

export async function setSetting(db: Queryable, key: string, value: string) {
  await db.query(
    `insert into settings (key, value) values ($1, $2)
     on conflict (key) do update set value = excluded.value`,
    [key, value],
  )
}

function toBooking(row: Row): Booking {
  return {
    id: String(row.id),
    airbnbCode: String(row.airbnb_code),
    propertyId: String(row.property_id),
    guestName: String(row.guest_name),
    guests: Number(row.guests),
    checkIn: isoRequired(row.check_in),
    checkOut: isoRequired(row.check_out),
    status: row.status as Booking['status'],
  }
}

function toAirbnbEvent(row: Row): AirbnbEvent {
  return {
    id: String(row.id),
    kind: row.kind as AirbnbEvent['kind'],
    at: isoRequired(row.at),
    propertyId: String(row.property_id),
    bookingId: text(row.booking_id),
    summary: String(row.summary),
    ...(row.seen ? { seen: true } : {}),
  }
}

export async function loadPerson(db: Queryable, personId: string): Promise<Person | null> {
  const { rows } = await db.query<Row>('select * from people where id = $1', [personId])
  const row = rows[0]
  if (!row) return null
  const assignments = await db.query<{ property_id: string }>(
    'select property_id from person_properties where person_id = $1',
    [personId],
  )
  return {
    id: String(row.id),
    name: String(row.name),
    role: row.role as Person['role'],
    phone: String(row.phone),
    propertyIds: assignments.rows.map((assignment) => assignment.property_id),
  }
}

export async function loadState(db: Queryable, clock: string): Promise<RelaisState> {
  const select = async (sql: string) => (await db.query<Row>(sql)).rows

  const [
    peopleRows,
    assignments,
    propertyRows,
    stepRows,
    bookingRows,
    rotationRows,
    missionRows,
    incidentRows,
    historyRows,
    noteRows,
    eventRows,
  ] = [
    await select('select * from people order by position, name'),
    await select('select * from person_properties'),
    await select('select * from properties order by position, name'),
    await select('select * from property_steps order by property_id, position'),
    await select('select * from bookings order by check_in, id'),
    await select('select * from rotations order by id'),
    await select('select * from missions order by rotation_id, position'),
    await select('select * from incidents order by reported_at, id'),
    await select('select * from history_events order by at, id'),
    await select('select * from handoff_notes order by at, id'),
    await select('select * from airbnb_events order by at desc, id'),
  ]

  const people: Person[] = peopleRows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    role: row.role as Person['role'],
    phone: String(row.phone),
    propertyIds: assignments
      .filter((assignment) => assignment.person_id === row.id)
      .map((assignment) => String(assignment.property_id)),
  }))

  const properties: Property[] = propertyRows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    address: String(row.address),
    timeZone: String(row.time_zone),
    airbnbListingId: String(row.airbnb_listing_id),
    photoUrl: row.photo_url ? String(row.photo_url) : null,
    nightlyRate: Number(row.nightly_rate),
    capacity: Number(row.capacity),
    bedrooms: Number(row.bedrooms),
    surface: Number(row.surface),
    checkInFrom: String(row.check_in_from),
    checkOutBefore: String(row.check_out_before),
    access: String(row.access),
    wifi: { network: String(row.wifi_network), password: String(row.wifi_password) },
    steps: stepRows
      .filter((step) => step.property_id === row.id)
      .map((step) => ({
        kind: step.kind as Property['steps'][number]['kind'],
        label: String(step.label),
        required: Boolean(step.required),
        durationMinutes: Number(step.duration_minutes),
      })),
  }))

  const missionList: Mission[] = missionRows.map((row) => ({
    id: String(row.id),
    rotationId: String(row.rotation_id),
    kind: row.kind as Mission['kind'],
    label: String(row.label),
    required: Boolean(row.required),
    order: Number(row.position),
    assigneeId: text(row.assignee_id),
    start: iso(row.starts_at),
    end: iso(row.ends_at),
    due: iso(row.due_at),
    status: row.status as Mission['status'],
    instructions: String(row.instructions),
    ...(row.needs_review ? { needsReview: true } : {}),
    ...(row.done_at ? { doneAt: iso(row.done_at)! } : {}),
  }))

  return {
    clock,
    people,
    properties,
    bookings: bookingRows.filter((row) => !row.pending).map(toBooking),
    rotations: rotationRows.map((row) => ({
      id: String(row.id),
      propertyId: String(row.property_id),
      arrivalId: String(row.arrival_id),
      ...(row.departure_id ? { departureId: String(row.departure_id) } : {}),
      ...(row.ready_at
        ? {
            outcome: {
              readyAt: isoRequired(row.ready_at),
              delayMinutes: Number(row.delay_minutes ?? 0),
              cause: text(row.delay_cause),
            },
          }
        : {}),
    })),
    missions: missionList,
    incidents: incidentRows.map((row) => ({
      id: String(row.id),
      rotationId: String(row.rotation_id),
      kind: row.kind as Incident['kind'],
      note: String(row.note),
      blocking: Boolean(row.blocking),
      ownerId: String(row.owner_id),
      reportedBy: String(row.reported_by),
      reportedAt: isoRequired(row.reported_at),
      closedAt: iso(row.closed_at),
      closedBy: text(row.closed_by),
    })),
    history: historyRows.map((row) => ({
      id: String(row.id),
      rotationId: text(row.rotation_id),
      action: row.action as HistoryEvent['action'],
      actorId: String(row.actor_id),
      at: isoRequired(row.at),
      summary: String(row.summary),
      ...(row.before != null ? { before: String(row.before) } : {}),
      ...(row.after != null ? { after: String(row.after) } : {}),
    })),
    handoffNotes: noteRows.map((row) => ({
      id: String(row.id),
      authorId: String(row.author_id),
      at: isoRequired(row.at),
      text: String(row.text),
    })),
    airbnb: {
      lastSyncAt: await getSetting(db, 'airbnb_last_sync_at'),
      events: eventRows.filter((row) => !row.pending).map(toAirbnbEvent),
      pending: {
        events: eventRows.filter((row) => row.pending).map(toAirbnbEvent),
        bookings: bookingRows.filter((row) => row.pending).map(toBooking),
      },
    },
  }
}
