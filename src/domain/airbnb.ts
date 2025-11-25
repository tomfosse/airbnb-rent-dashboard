import { dateInputValue, isBefore, toZonedIso } from '../lib/time'
import type { Booking, Property } from './types'

export const AIRBNB_HOST_FEE = 0.03

const DAY_MS = 24 * 60 * 60 * 1000

export function nightsOf(booking: Booking, timeZone: string) {
  const firstNight = Date.parse(dateInputValue(booking.checkIn, timeZone))
  const lastMorning = Date.parse(dateInputValue(booking.checkOut, timeZone))
  return Math.round((lastMorning - firstNight) / DAY_MS)
}

export function payoutOf(booking: Booking, property: Property) {
  return Math.round(
    nightsOf(booking, property.timeZone) * property.nightlyRate * (1 - AIRBNB_HOST_FEE),
  )
}

export function isPaidOut(booking: Booking, now: string) {
  return isBefore(new Date(Date.parse(booking.checkIn) + DAY_MS).toISOString(), now)
}

export function stayTonight(bookings: Booking[], property: Property, now: string) {
  const endOfToday = toZonedIso(dateInputValue(now, property.timeZone), '23:59', property.timeZone)
  return bookings.find(
    (booking) =>
      booking.propertyId === property.id &&
      booking.status === 'confirmed' &&
      isBefore(booking.checkIn, endOfToday) &&
      isBefore(now, booking.checkOut),
  )
}
