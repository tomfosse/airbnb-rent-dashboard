import { describe, expect, it } from 'vitest'
import { formatHour, timeInputValue, toZonedIso } from './time'

describe('toZonedIso', () => {
  it('reads the wall clock time in the property time zone', () => {
    expect(toZonedIso('2025-10-17', '14:30', 'Europe/Paris')).toBe('2025-10-17T12:30:00.000Z')
    expect(toZonedIso('2025-10-17', '14:30', 'America/Montreal')).toBe('2025-10-17T18:30:00.000Z')
  })

  it('follows the switch to winter time', () => {
    expect(toZonedIso('2025-10-27', '09:00', 'Europe/Paris')).toBe('2025-10-27T08:00:00.000Z')
  })

  it('round trips with the input helpers', () => {
    const iso = toZonedIso('2025-10-17', '08:05', 'Europe/Paris')
    expect(timeInputValue(iso, 'Europe/Paris')).toBe('08:05')
    expect(formatHour(iso, 'Europe/Paris')).toBe('08 h 05')
  })
})
