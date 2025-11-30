import { dateInputValue } from '../lib/time'
import { bookedNights, isPaidOut, payoutOf } from './airbnb'
import type { Booking, Property, Rotation } from './types'

export function monthNights(bookings: Booking[], property: Property, now: string) {
  const month = dateInputValue(now, property.timeZone).slice(0, 7)
  const [year, monthIndex] = month.split('-').map(Number)
  const length = new Date(Date.UTC(year, monthIndex, 0)).getUTCDate()
  const nights = bookedNights(bookings, property, `${month}-01T12:00:00Z`, length)
  return { booked: nights.filter(Boolean).length, length }
}

export function monthRevenue(
  bookings: Booking[],
  property: Property,
  now: string,
  sentBookingIds: Set<string | null>,
) {
  const month = dateInputValue(now, property.timeZone).slice(0, 7)
  const stays = bookings.filter(
    (booking) =>
      booking.propertyId === property.id &&
      booking.status === 'confirmed' &&
      dateInputValue(booking.checkIn, property.timeZone).slice(0, 7) === month,
  )
  return stays.reduce(
    (total, booking) => {
      const amount = payoutOf(booking, property)
      const paid = sentBookingIds.has(booking.id) || isPaidOut(booking, now)
      return {
        expected: total.expected + amount,
        paid: total.paid + (paid ? amount : 0),
      }
    },
    { expected: 0, paid: 0 },
  )
}

export function punctuality(rotations: Rotation[]) {
  const outcomes = rotations.flatMap((rotation) => (rotation.outcome ? [rotation.outcome] : []))
  const late = outcomes.filter((outcome) => outcome.delayMinutes > 0)
  const averageDelay =
    late.length === 0
      ? 0
      : Math.round(late.reduce((sum, outcome) => sum + outcome.delayMinutes, 0) / late.length)
  return { total: outcomes.length, onTime: outcomes.length - late.length, averageDelay }
}
