import { Banknote, CalendarClock, CalendarPlus, CalendarX2, MessageSquare } from 'lucide-react'
import type { AirbnbEventKind } from '../domain/types'

export const airbnbEventIcons: Record<AirbnbEventKind, typeof Banknote> = {
  reservation_created: CalendarPlus,
  reservation_changed: CalendarClock,
  reservation_cancelled: CalendarX2,
  guest_message: MessageSquare,
  payout_sent: Banknote,
}
