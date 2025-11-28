const MINUTE = 60_000

const formatters = new Map<string, Intl.DateTimeFormat>()

function formatterFor(timeZone: string, options: Intl.DateTimeFormatOptions) {
  const key = `${timeZone}|${JSON.stringify(options)}`
  let format = formatters.get(key)
  if (!format) {
    format = new Intl.DateTimeFormat('fr-FR', { timeZone, ...options })
    formatters.set(key, format)
  }
  return format
}

export function minutesBetween(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / MINUTE)
}

export function addMinutes(iso: string, minutes: number) {
  return new Date(Date.parse(iso) + minutes * MINUTE).toISOString()
}

export function isBefore(a: string, b: string) {
  return Date.parse(a) < Date.parse(b)
}

export function formatHour(iso: string, timeZone: string) {
  return formatterFor(timeZone, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .format(new Date(iso))
    .replace(':', ' h ')
}

export function formatDay(iso: string, timeZone: string) {
  return formatterFor(timeZone, { weekday: 'short', day: 'numeric', month: 'short' }).format(
    new Date(iso),
  )
}

export function formatLongDay(iso: string, timeZone: string) {
  const day = formatterFor(timeZone, { weekday: 'long', day: 'numeric', month: 'long' }).format(
    new Date(iso),
  )
  return day.charAt(0).toUpperCase() + day.slice(1)
}

export function isSameDay(a: string, b: string, timeZone: string) {
  return dateInputValue(a, timeZone) === dateInputValue(b, timeZone)
}

export function formatDuration(minutes: number) {
  const total = Math.abs(minutes)
  if (total < 60) return `${total} min`
  const hours = Math.floor(total / 60)
  const rest = total % 60
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, '0')}`
}

function zonedParts(iso: string, timeZone: string) {
  const parts = formatterFor(timeZone, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso))
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '00'
  return {
    year: pick('year'),
    month: pick('month'),
    day: pick('day'),
    hour: pick('hour'),
    minute: pick('minute'),
  }
}

export function dateInputValue(iso: string, timeZone: string) {
  const { year, month, day } = zonedParts(iso, timeZone)
  return `${year}-${month}-${day}`
}

export function timeInputValue(iso: string, timeZone: string) {
  const { hour, minute } = zonedParts(iso, timeZone)
  return `${hour}:${minute}`
}

function offsetMinutes(timestamp: number, timeZone: string) {
  const iso = new Date(timestamp).toISOString()
  const { year, month, day, hour, minute } = zonedParts(iso, timeZone)
  const wallClock = Date.UTC(+year, +month - 1, +day, +hour, +minute)
  return Math.round((wallClock - Math.floor(timestamp / MINUTE) * MINUTE) / MINUTE)
}

export function toZonedIso(day: string, time: string, timeZone: string) {
  const [year, month, date] = day.split('-').map(Number)
  const [hour, minute] = time.split(':').map(Number)
  const wallClock = Date.UTC(year, month - 1, date, hour, minute)
  const guess = wallClock - offsetMinutes(wallClock, timeZone) * MINUTE
  return new Date(wallClock - offsetMinutes(guess, timeZone) * MINUTE).toISOString()
}
