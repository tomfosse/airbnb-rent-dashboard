import { z } from 'zod'
import type { ClientAction } from './permissions'

const id = z.string().min(1).max(120)
const instant = z.iso.datetime({ offset: true })
const actorId = id

const incidentKind = z.enum(['access', 'damage', 'water', 'supplies', 'other'])

const actionSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('mission/assign'),
    missionId: id,
    assigneeId: id,
    start: instant,
    end: instant,
    due: instant.nullable(),
    actorId,
  }),
  z.object({ type: z.literal('mission/accept'), missionId: id, actorId }),
  z.object({ type: z.literal('mission/decline'), missionId: id, actorId }),
  z.object({ type: z.literal('mission/complete'), missionId: id, actorId }),
  z.object({ type: z.literal('mission/release'), missionId: id, actorId }),
  z.object({
    type: z.literal('incident/report'),
    incident: z.object({
      id: z
        .string()
        .regex(/^inc-[a-z0-9-]{8,64}$/)
        .optional(),
      rotationId: id,
      kind: incidentKind,
      note: z.string().trim().min(1).max(2000),
      blocking: z.boolean(),
      ownerId: id,
    }),
    actorId,
  }),
  z.object({ type: z.literal('incident/close'), incidentId: id, actorId }),
  z.object({
    type: z.literal('incident/set-blocking'),
    incidentId: id,
    blocking: z.boolean(),
    actorId,
  }),
  z.object({
    type: z.literal('booking/change-arrival'),
    bookingId: id,
    checkIn: instant,
    actorId,
  }),
  z.object({ type: z.literal('booking/cancel'), bookingId: id, actorId }),
  z.object({
    type: z.literal('handoff/add-note'),
    text: z.string().trim().min(1).max(2000),
    actorId,
  }),
  z.object({ type: z.literal('airbnb/sync') }),
  z.object({ type: z.literal('airbnb/mark-seen'), eventId: id }),
])

export function parseAction(input: unknown): ClientAction | null {
  const parsed = actionSchema.safeParse(input)
  return parsed.success ? parsed.data : null
}
