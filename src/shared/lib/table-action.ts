import type { ActionInput, ActionSuccess, Actions } from '@shared/actions'
import type { ActionResult } from '@shared/core/types/action.types'
import type { TableCacheTarget, TableDescriptor, TableFetchAction, TableResult } from '@shared/core/types/table.types'
import { mutate } from 'swr'
import { type ActionCaller, createServerAction } from './client-action'

const tableCacheNamespace = 'adas-table'

export type TableCacheKey<FetchData = unknown> = readonly [typeof tableCacheNamespace, string, TableDescriptor<FetchData>]

export function createTableCacheKey<FetchData>(target: TableCacheTarget, descriptor: TableDescriptor<FetchData>): TableCacheKey<FetchData> {
  return [tableCacheNamespace, target.cacheKey, descriptor]
}

function isTableCacheKey(key: unknown, cacheKeys?: ReadonlySet<string>): key is TableCacheKey {
  return (
    Array.isArray(key) &&
    key.length === 3 &&
    key[0] === tableCacheNamespace &&
    typeof key[1] === 'string' &&
    (!cacheKeys || cacheKeys.has(key[1]))
  )
}

// El `mutate` global con filtro omite las claves de useSWRInfinite: las tablas de carga continua montadas se registran aquí.
const infiniteTableRevalidators = new Map<string, Set<() => Promise<unknown>>>()

export function registerInfiniteTable(target: TableCacheTarget, revalidate: () => Promise<unknown>) {
  const revalidators = infiniteTableRevalidators.get(target.cacheKey) ?? new Set()
  infiniteTableRevalidators.set(target.cacheKey, revalidators.add(revalidate))

  return () => {
    revalidators.delete(revalidate)
  }
}

/** @public */
export function invalidateTableCache(targets: readonly TableCacheTarget[]) {
  const cacheKeys = new Set(targets.map(target => target.cacheKey))
  const infiniteRevalidations = [...cacheKeys].flatMap(cacheKey =>
    [...(infiniteTableRevalidators.get(cacheKey) ?? [])].map(revalidate => revalidate())
  )

  return Promise.all([mutate(key => isTableCacheKey(key, cacheKeys), undefined, { revalidate: true }), ...infiniteRevalidations])
}

export function withTableInvalidation<Arguments extends unknown[], Result extends { status: 'error' | 'success' }>(
  action: (...args: Arguments) => Promise<Result>,
  targets: readonly TableCacheTarget[],
  invalidate: (targets: readonly TableCacheTarget[]) => Promise<unknown> = invalidateTableCache
) {
  return async (...args: Arguments) => {
    const result = await action(...args)

    if (result.status === 'success') {
      await invalidate(targets).catch(() => undefined)
    }

    return result
  }
}

type ExtractTableFetchData<Name extends Actions> =
  ActionInput<Name> extends {
    fetchData?: infer FetchData
  }
    ? FetchData
    : undefined

type ExtractTableResult<Name extends Actions> =
  ActionSuccess<Name> extends {
    data: TableResult<infer Item extends object, infer ExtraData>
  }
    ? TableResult<Item, ExtraData>
    : never

type ExtractTableItem<Name extends Actions> =
  ExtractTableResult<Name> extends TableResult<infer Item extends object, unknown> ? Item : never

type ExtractTableExtraData<Name extends Actions> = ExtractTableResult<Name> extends TableResult<object, infer ExtraData> ? ExtraData : never

type TableActionExtractor<Name extends Actions> = (
  result: Extract<ActionResult<ActionSuccess<Name>>, { status: 'success' }>
) => ExtractTableResult<Name>

export function createTableFetchAction<Name extends Actions>(actionName: Name, extractData?: TableActionExtractor<Name>) {
  const action = createServerAction(actionName)

  const fetchAction = async (descriptor: TableDescriptor<ExtractTableFetchData<Name>>) => {
    const result = await action(descriptor as unknown as ActionInput<Name>)

    if (result.status === 'error') {
      return result
    }

    const tableResult = extractData
      ? extractData(result as Extract<ActionResult<ActionSuccess<Name>>, { status: 'success' }>)
      : (result as unknown as { data: ExtractTableResult<Name> }).data

    return {
      status: 'success',
      message: result.message,
      ...tableResult,
    }
  }

  return Object.assign(fetchAction, {
    cacheKey: actionName,
  }) as TableFetchAction<ExtractTableItem<Name>, ExtractTableFetchData<Name>, ExtractTableExtraData<Name>>
}

type NbaseListQuery = { limit: number; page: number; search: string | undefined; sort: string | undefined }

type ExtractNbaseListItem<Name extends Actions> =
  ActionSuccess<Name> extends { data: { items: Array<infer Item extends object> } } ? Item : never

type ExtractNbaseListFilters<Name extends Actions> = Omit<NonNullable<ActionInput<Name>>, keyof NbaseListQuery>

export function toNbaseListQuery({
  fetchData,
  filterValue,
  page,
  rowsPerPage,
  sortDescriptor,
}: TableDescriptor<Record<string, unknown> | undefined>): Record<string, unknown> & NbaseListQuery {
  return {
    ...fetchData,
    limit: rowsPerPage,
    page,
    search: filterValue.trim() || undefined,
    sort: sortDescriptor ? `${sortDescriptor.direction === 'descending' ? '-' : ''}${sortDescriptor.column}` : undefined,
  }
}

/**
 * Tabla remota sobre una action que llama a un listado paginado de NBase (`{ items, meta: { total } }`). El descriptor
 * se traduce a `page`, `limit`, `search` y `sort`, donde el `id` de la columna ordenada es el campo de `sort` (con `-`
 * en orden descendente); `fetchData` lleva los demás filtros del endpoint.
 * @public
 */
export function createNbaseListFetchAction<Name extends Actions>(actionName: Name) {
  const action = createServerAction(actionName) as (
    input: unknown
  ) => Promise<ActionResult<{ data: { items: object[]; meta: { total: number } } }>>

  const fetchAction = async (descriptor: TableDescriptor<ExtractNbaseListFilters<Name>>) => {
    const result = await action(toNbaseListQuery(descriptor))

    if (result.status === 'error') {
      return result
    }

    return { status: 'success', message: result.message, items: result.data.items, total: result.data.meta.total }
  }

  return Object.assign(fetchAction, {
    cacheKey: actionName,
  }) as TableFetchAction<ExtractNbaseListItem<Name>, ExtractNbaseListFilters<Name>>
}

export function createTableMutationAction<Name extends Actions>(
  actionName: Name,
  ...targets: readonly TableCacheTarget[]
): ActionCaller<Name> {
  const action = createServerAction(actionName) as (data?: ActionInput<Name>) => ReturnType<ActionCaller<Name>>
  return withTableInvalidation(action, targets) as ActionCaller<Name>
}
