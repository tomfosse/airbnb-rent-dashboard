import { dateInputValue, isBefore } from '../lib/time'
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
  const today = dateInputValue(now, property.timeZone)
  return bookings.find(
    (booking) =>
      booking.propertyId === property.id &&
      booking.status === 'confirmed' &&
      dateInputValue(booking.checkIn, property.timeZone) <= today &&
      today < dateInputValue(booking.checkOut, property.timeZone),
  )
}

export function bookedNights(bookings: Booking[], property: Property, now: string, count = 7) {
  const firstNight = Date.parse(dateInputValue(now, property.timeZone))
  const stays = bookings.filter(
    (booking) => booking.propertyId === property.id && booking.status === 'confirmed',
  )
  return Array.from({ length: count }, (_, index) => {
    const night = new Date(firstNight + index * DAY_MS).toISOString().slice(0, 10)
    return stays.some(
      (stay) =>
        dateInputValue(stay.checkIn, property.timeZone) <= night &&
        night < dateInputValue(stay.checkOut, property.timeZone),
    )
  })
}
