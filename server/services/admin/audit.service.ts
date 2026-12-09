import { z } from 'zod'
import type { TableResult } from '../../../shared/core/types/table.types'
import { type AuditEventRow, auditEventSchema, type LoadAuditEventsInput } from '../../../shared/schemas/admin/audit.schema'
import { type NbaseQuery, nbaseResponse } from '../../utils/nbase-api'
import type { NbaseResult } from '../../utils/nbase-backend'
import { nbaseRequest, paginatedSchema, toPageQuery } from '../../utils/nbase-client'

const auditPageResponse = nbaseResponse(
  'AuditEventsListResponseDto',
  paginatedSchema(auditEventSchema).extend({ nextCursor: z.string().min(1).nullable() })
)

export async function fetchAuditEvents(token: string, descriptor: LoadAuditEventsInput): Promise<NbaseResult<TableResult<AuditEventRow>>> {
  const { limit, page } = toPageQuery(descriptor)
  const result = await nbaseRequest(
    token,
    {
      method: 'GET',
      path: '/audit-events',
      query: {
        page,
        limit,
        pagination: 'cursor',
        cursor: descriptor.cursor,
        action: descriptor.fetchData?.action,
        from: descriptor.fetchData?.from,
      } satisfies NbaseQuery<'/audit-events'>,
    },
    auditPageResponse
  )

  return result.ok
    ? { ok: true, value: { items: result.value.items, total: result.value.meta.total, nextCursor: result.value.nextCursor } }
    : result
}
