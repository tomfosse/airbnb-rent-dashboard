import type { Booking } from '../../domain/types'
import { formatDay, formatHour, isBefore, isSameDay } from '../../lib/time'

export type Situation = 'occupied' | 'leaving' | 'free'

export function currentStay(stays: Booking[], now: string) {
  return stays.find(
    (booking) =>
      booking.status === 'confirmed' &&
      !isBefore(now, booking.checkIn) &&
      isBefore(now, booking.checkOut),
  )
}

export function situationOf(stay: Booking | undefined, now: string, timeZone: string) {
  if (!stay) return { kind: 'free' as Situation, label: 'Libre', detail: null }
  if (isSameDay(stay.checkOut, now, timeZone)) {
    return {
      kind: 'leaving' as Situation,
      label: `Départ à ${formatHour(stay.checkOut, timeZone)}`,
      detail: stay.guestName,
    }
  }
  return {
    kind: 'occupied' as Situation,
    label: `Occupé jusqu’au ${formatDay(stay.checkOut, timeZone)}`,
    detail: stay.guestName,
  }
}
