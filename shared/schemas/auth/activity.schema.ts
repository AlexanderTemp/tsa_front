import { z } from 'zod'

const activityPersonSchema = z.object({
  id: z.string(),
  email: z.string(),
  givenNames: z.string().nullable(),
  firstSurname: z.string().nullable(),
})

export type ActivityPerson = z.infer<typeof activityPersonSchema>

export const activityEventSchema = z.object({
  id: z.string(),
  occurredAt: z.string(),
  action: z.string(),
  actor: activityPersonSchema.nullable(),
  target: activityPersonSchema.nullable(),
  entityType: z.string().nullable(),
  entityId: z.string().nullable(),
  ip: z.string().nullable(),
  userAgent: z.string().nullable(),
  metadata: z.unknown(),
})

export type ActivityEvent = z.infer<typeof activityEventSchema>

export const loadActivitySchema = z.object({ page: z.number().int().min(1).max(1000) })

export type LoadActivityInput = z.infer<typeof loadActivitySchema>

export type ActivityPage = {
  items: ActivityEvent[]
  page: number
  pageCount: number
  total: number
}
