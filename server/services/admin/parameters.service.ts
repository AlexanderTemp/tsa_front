import type { TableResult } from '../../../shared/core/types/table.types'
import {
  type AdminParameterRow,
  adminParameterSchema,
  type LoadParametersInput,
  type SaveParameterInput,
} from '../../../shared/schemas/admin/parameters.schema'
import { type NbaseQuery, type NbaseSchema, type NbaseSortField, nbaseResponse } from '../../utils/nbase-api'
import type { NbaseResult } from '../../utils/nbase-backend'
import { nbaseRequest, paginatedSchema, toPageQuery, toQueryValue } from '../../utils/nbase-client'

const parameterSortFields: Record<string, NbaseSortField<'/parameters'>> = {
  name: 'name',
  group: 'group',
  code: 'code',
  sortOrder: 'sortOrder',
  status: 'isActive',
}

const parameterResponse = nbaseResponse('ParameterResponseDto', adminParameterSchema)
const parametersPageResponse = nbaseResponse('ParametersListResponseDto', paginatedSchema(adminParameterSchema))

export async function fetchParameters(
  token: string,
  descriptor: LoadParametersInput
): Promise<NbaseResult<TableResult<AdminParameterRow>>> {
  const result = await nbaseRequest(
    token,
    {
      method: 'GET',
      path: '/parameters',
      query: {
        ...toPageQuery(descriptor, parameterSortFields),
        group: descriptor.fetchData?.group?.trim() || undefined,
        isActive: toQueryValue(descriptor.fetchData?.isActive),
      } satisfies NbaseQuery<'/parameters'>,
    },
    parametersPageResponse
  )

  return result.ok ? { ok: true, value: { items: result.value.items, total: result.value.meta.total } } : result
}

export async function saveParameter(token: string, input: SaveParameterInput): Promise<NbaseResult<AdminParameterRow>> {
  if (!input.id) {
    if (input.group === undefined || input.code === undefined) {
      return { ok: false, status: 400, message: 'Faltan el grupo o el código del parámetro.' }
    }

    return nbaseRequest(
      token,
      {
        method: 'POST',
        path: '/parameters',
        body: {
          group: input.group,
          code: input.code,
          name: input.name,
          ...(input.description ? { description: input.description } : {}),
          sortOrder: input.sortOrder,
        } satisfies NbaseSchema<'CreateParameterDto'>,
      },
      parameterResponse
    )
  }

  return nbaseRequest(
    token,
    {
      method: 'PATCH',
      path: '/parameters/{id}',
      params: { id: input.id },
      body: {
        name: input.name,
        description: input.description || null,
        sortOrder: input.sortOrder,
      } satisfies NbaseSchema<'UpdateParameterDto'>,
    },
    parameterResponse
  )
}

export function setParameterActive(token: string, id: string, isActive: boolean) {
  return nbaseRequest(
    token,
    { method: 'PATCH', path: '/parameters/{id}', params: { id }, body: { isActive } satisfies NbaseSchema<'UpdateParameterDto'> },
    parameterResponse
  )
}
