import type { TableResult } from '../../../shared/core/types/table.types'
import { type LoadPlanInput, type PlanRow, planRowSchema, type SavePlanInput } from '../../../shared/schemas/timestamp/plan-crud.schema'
import { toPlanFormPayload } from '../../../shared/schemas/timestamp/plan-form.schema'
import { nbaseResponse } from '../../utils/nbase-api'
import type { NbaseResult } from '../../utils/nbase-backend'
import { type NbaseBodyFields, nbaseRequest, paginatedSchema, toNbaseBody, toPageQuery, toQueryValue } from '../../utils/nbase-client'

const rowSchema = nbaseResponse('TimestampPlanResponseDto', planRowSchema)

/** Campos de `POST /timestamp/plans` (`CreateTimestampPlanDto`). */
const createBody: NbaseBodyFields = { fields: ['code', 'name', 'description', 'monthlyQuota', 'ratePerMinute', 'durationMonths'] }

/** Campos de `PATCH /timestamp/plans/{id}` (`UpdateTimestampPlanDto`). */
const updateBody: NbaseBodyFields = { fields: ['name', 'description', 'monthlyQuota', 'ratePerMinute'], clearable: ['description'] }

/** Listado paginado en el backend (`page`, `limit`, `search`, `sort`). */
export async function fetchPlan(token: string, descriptor: LoadPlanInput): Promise<NbaseResult<TableResult<PlanRow>>> {
  const result = await nbaseRequest(
    token,
    {
      method: 'GET',
      path: '/timestamp/plans',
      query: { ...toPageQuery(descriptor), isActive: toQueryValue(descriptor.fetchData?.isActive) },
    },
    paginatedSchema(rowSchema)
  )
  return result.ok ? { ok: true, value: { items: result.value.items, total: result.value.meta.total } } : result
}

export function savePlan(token: string, input: SavePlanInput) {
  const { id, ...values } = input
  const payload = toPlanFormPayload(values)
  return id
    ? nbaseRequest(
        token,
        { method: 'PATCH', path: '/timestamp/plans/{id}', params: { id }, body: toNbaseBody(payload, updateBody) },
        rowSchema
      )
    : nbaseRequest(token, { method: 'POST', path: '/timestamp/plans', body: toNbaseBody(payload, createBody) }, rowSchema)
}

export function setPlanActive(token: string, id: string, isActive: boolean) {
  return nbaseRequest(token, { method: 'PATCH', path: '/timestamp/plans/{id}', params: { id }, body: { isActive } }, rowSchema)
}
