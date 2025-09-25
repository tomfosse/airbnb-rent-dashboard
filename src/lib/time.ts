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

export function formatDuration(minutes: number) {
  const total = Math.abs(minutes)
  if (total < 60) return `${total} min`
  const hours = Math.floor(total / 60)
  const rest = total % 60
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, '0')}`
}
