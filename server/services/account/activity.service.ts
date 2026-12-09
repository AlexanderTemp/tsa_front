import { z } from 'zod'
import { type ActivityPage, activityEventSchema, type LoadActivityInput } from '../../../shared/schemas/auth/activity.schema'
import { type NbaseQuery, nbaseResponse } from '../../utils/nbase-api'
import type { NbaseResult } from '../../utils/nbase-backend'
import { nbaseRequest } from '../../utils/nbase-client'

const ACTIVITY_PAGE_SIZE = 20

const activityPageResponse = nbaseResponse(
  'ActivityListResponseDto',
  z.object({ items: z.array(activityEventSchema), meta: z.object({ page: z.number(), pageCount: z.number(), total: z.number() }) })
)

export async function fetchOwnActivity(token: string, { page }: LoadActivityInput): Promise<NbaseResult<ActivityPage>> {
  const result = await nbaseRequest(
    token,
    {
      method: 'GET',
      path: '/users/me/activity',
      query: { page: String(page), limit: String(ACTIVITY_PAGE_SIZE) } satisfies NbaseQuery<'/users/me/activity'>,
    },
    activityPageResponse
  )

  return result.ok ? { ok: true, value: { items: result.value.items, ...result.value.meta } } : result
}
