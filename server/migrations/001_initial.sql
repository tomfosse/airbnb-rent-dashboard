create table people (
  id text primary key,
  name text not null,
  role text not null check (role in ('host', 'cohost', 'cleaner')),
  phone text not null default '',
  email text unique,
  password_hash text,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table properties (
  id text primary key,
  name text not null,
  address text not null,
  time_zone text not null default 'Europe/Paris',
  airbnb_listing_id text not null unique,
  nightly_rate integer not null check (nightly_rate >= 0),
  capacity integer not null check (capacity > 0),
  bedrooms integer not null default 0,
  surface integer not null default 0,
  check_in_from text not null default '16:00',
  check_out_before text not null default '11:00',
  access text not null default '',
  wifi_network text not null default '',
  wifi_password text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table person_properties (
  person_id text not null references people (id) on delete cascade,
  property_id text not null references properties (id) on delete cascade,
  primary key (person_id, property_id)
);

create table property_steps (
  property_id text not null references properties (id) on delete cascade,
  position integer not null,
  kind text not null,
  label text not null,
  required boolean not null default true,
  duration_minutes integer not null check (duration_minutes > 0),
  primary key (property_id, position)
);

create table bookings (
  id text primary key,
  airbnb_code text not null,
  property_id text not null references properties (id),
  guest_name text not null,
  guests integer not null check (guests > 0),
  check_in timestamptz not null,
  check_out timestamptz not null,
  status text not null check (status in ('confirmed', 'cancelled')),
  pending boolean not null default false,
  check (check_out > check_in)
);

create index bookings_property_check_in on bookings (property_id, check_in);

create table rotations (
  id text primary key,
  property_id text not null references properties (id),
  arrival_id text not null unique references bookings (id),
  departure_id text references bookings (id),
  ready_at timestamptz,
  delay_minutes integer,
  delay_cause text
);

create table missions (
  id text primary key,
  rotation_id text not null references rotations (id) on delete cascade,
  kind text not null,
  label text not null,
  required boolean not null,
  position integer not null,
  assignee_id text references people (id),
  starts_at timestamptz,
  ends_at timestamptz,
  due_at timestamptz,
  status text not null check (status in ('to_assign', 'proposed', 'accepted', 'done')),
  instructions text not null default '',
  needs_review boolean not null default false
);

create index missions_rotation on missions (rotation_id);
create index missions_assignee on missions (assignee_id) where assignee_id is not null;

create table incidents (
  id text primary key,
  rotation_id text not null references rotations (id) on delete cascade,
  kind text not null,
  note text not null,
  blocking boolean not null,
  owner_id text not null references people (id),
  reported_by text not null references people (id),
  reported_at timestamptz not null,
  closed_at timestamptz,
  closed_by text references people (id)
);

create table history_events (
  id text primary key,
  rotation_id text references rotations (id) on delete cascade,
  action text not null,
  actor_id text not null references people (id),
  at timestamptz not null,
  summary text not null,
  before text,
  after text
);

create index history_events_rotation on history_events (rotation_id, at);

create table handoff_notes (
  id text primary key,
  author_id text not null references people (id),
  at timestamptz not null,
  text text not null
);

create table airbnb_events (
  id text primary key,
  kind text not null,
  at timestamptz not null,
  property_id text not null references properties (id),
  booking_id text,
  summary text not null,
  seen boolean not null default false,
  pending boolean not null default false
);

create table settings (
  key text primary key,
  value text not null
);

create table sessions (
  id text primary key,
  person_id text not null references people (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index sessions_person on sessions (person_id);
