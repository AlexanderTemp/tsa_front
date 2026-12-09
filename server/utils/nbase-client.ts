import { type ZodType, z } from 'zod'
import type { TableDescriptor } from '../../shared/core/types/table.types'
import { type BackendRequestOptions, backendRequest } from './backend-client'
import type { NbaseEndpoint, NbasePath } from './nbase-api'
import { errorFrom, type NbaseResult } from './nbase-backend'

type NbaseRequest<Path extends NbasePath> = NbaseEndpoint<Path> & {
  body?: unknown
  query?: Record<string, string | undefined>
}

export function nbaseRequest<Path extends NbasePath>(token: string, request: NbaseRequest<Path>): Promise<NbaseResult<undefined>>
export function nbaseRequest<T, Path extends NbasePath>(
  token: string,
  request: NbaseRequest<Path>,
  schema: ZodType<T>
): Promise<NbaseResult<T>>
export async function nbaseRequest<T, Path extends NbasePath>(
  token: string,
  request: NbaseRequest<Path>,
  schema?: ZodType<T>
): Promise<NbaseResult<T | undefined>> {
  // El spread no conserva el tipo condicional de `params`: la ruta ya se validó en la firma.
  const response = await backendRequest({ ...request, headers: { authorization: `Bearer ${token}` } } as BackendRequestOptions<Path>)
  if (!response.ok) {
    return errorFrom(response.status, response.data)
  }

  if (!schema) {
    return { ok: true, value: undefined }
  }

  const parsed = schema.safeParse(response.data)
  return parsed.success
    ? { ok: true, value: parsed.data }
    : { ok: false, status: 502, message: `Respuesta inválida del backend (HTTP ${response.status})` }
}

/**
 * Los errores del backend (duplicados, reglas de negocio, validación) se devuelven con su mensaje en lugar de lanzarse,
 * para que lleguen a la interfaz también en producción.
 */
export function toActionResult<T>(result: NbaseResult<T>, message: string) {
  return result.ok
    ? { status: 'success' as const, message, data: result.value }
    : { status: 'error' as const, code: result.status, message: result.message }
}

export function paginatedSchema<Item extends ZodType>(itemSchema: Item) {
  return z.object({ items: z.array(itemSchema), meta: z.object({ total: z.number() }) })
}

export function toPageQuery(
  { filterValue, page, rowsPerPage, sortDescriptor }: TableDescriptor<unknown>,
  sortFields: Partial<Record<string, string>> = {}
) {
  const field = sortDescriptor?.column ? sortFields[sortDescriptor.column] : undefined

  return {
    page: String(page),
    limit: String(rowsPerPage),
    search: filterValue.trim() || undefined,
    sort: field && (sortDescriptor?.direction === 'descending' ? `-${field}` : field),
  }
}

export function toQueryValue(value: boolean | number | string | undefined) {
  return value === undefined ? undefined : String(value)
}

export type NbaseBodyFields = { clearable?: readonly string[]; fields: readonly string[] }

/**
 * Solo incluye los campos del DTO, porque el backend rechaza los demás, y omite los vacíos (`''`, `null`), porque
 * valida los opcionales solo si llegan; los campos `clearable` vacíos se envían como `null` para vaciar el valor.
 */
export function toNbaseBody(values: Record<string, unknown>, { clearable = [], fields }: NbaseBodyFields) {
  const body: Record<string, unknown> = {}

  for (const field of fields) {
    const value = values[field]
    if (value === '' || value === null) {
      if (clearable.includes(field)) body[field] = null
    } else if (value !== undefined) {
      body[field] = value
    }
  }

  return body
}
