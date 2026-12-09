import type { ZodType, z } from 'zod'
import type { components, paths } from '../generated/nbase-api'

type NbaseSchemas = components['schemas']

export type NbaseSchema<Name extends keyof NbaseSchemas> = NbaseSchemas[Name]

/** Prefijo de las rutas del contrato; `BACKEND_BASE_URL` ya lo incluye. */
type ApiPrefix = '/api/v1'

export type NbasePath = keyof paths extends infer Path ? (Path extends `${ApiPrefix}${infer Rest}` ? Rest : never) : never

type ContractPath<Path extends NbasePath> = `${ApiPrefix}${Path}` & keyof paths
type HttpMethod = 'delete' | 'get' | 'patch' | 'post' | 'put'

/** @public */
export type NbaseMethod<Path extends NbasePath> = {
  [Method in HttpMethod]: [paths[ContractPath<Path>][Method]] extends [undefined] ? never : Uppercase<Method>
}[HttpMethod]

type PathParamNames<Path extends string> = Path extends `${string}{${infer Name}}${infer Rest}` ? Name | PathParamNames<Rest> : never

/**
 * Endpoint de NBase: la ruta del contrato y sus parámetros por separado. `tsc` rechaza una ruta o un método que el
 * contrato no tiene, y `check:nbase-contract` recolecta estos literales para saber qué endpoints usa el frontend.
 */
export type NbaseEndpoint<Path extends NbasePath> = {
  method: NbaseMethod<Path>
  path: Path
} & ([PathParamNames<Path>] extends [never] ? { params?: undefined } : { params: Record<PathParamNames<Path>, string> })

type QueryParameters<Path extends NbasePath> = paths[ContractPath<Path>] extends { get: { parameters: { query?: infer Query } } }
  ? NonNullable<Query>
  : never

export type NbaseQuery<Path extends NbasePath> = { [Key in keyof QueryParameters<Path>]?: string }

export type NbaseSortField<Path extends NbasePath> = Exclude<
  QueryParameters<Path> extends { sort?: infer Sort } ? NonNullable<Sort> : never,
  `-${string}`
>

/**
 * Vincula un esquema zod de respuesta con el DTO que devuelve el backend. Si el contrato cambia y el esquema ya
 * no acepta ese DTO, `tsc` marca esta llamada.
 */
export function nbaseResponse<Name extends keyof NbaseSchemas, Schema extends ZodType>(
  _dto: Name,
  schema: Schema & (NbaseSchemas[Name] extends z.input<Schema> ? unknown : `El esquema no acepta ${Name}`)
): Schema {
  return schema
}
