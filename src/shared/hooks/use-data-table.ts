import type { Selection } from '@heroui/react'
import type { ActionResult, ErrorState, SuccessState } from '@shared/core/types/action.types'
import type { TableDescriptor, TableFetchAction, TableResult, TableSortDescriptor } from '@shared/core/types/table.types'
import { startTransition, useEffect, useMemo, useState } from 'react'
import useSWR from 'swr'
import useSWRInfinite from 'swr/infinite'
import { useDebouncedValue } from '@/shared/hooks/use-debounced-value'
import { createTableCacheKey, registerInfiniteTable, type TableCacheKey } from '@/shared/lib/table-action'

/** @public */
export type TablePagination = 'infinite' | 'pages'

type UseDataTableOptions<Item extends Record<string, unknown>, FetchData = undefined, ExtraData = unknown> = {
  fetchAction?: TableFetchAction<Item, FetchData, ExtraData>
  fetchData?: FetchData
  initialRowsPerPage?: number
  initialSortDescriptor?: TableSortDescriptor
  localItems?: readonly Item[]
  /** `infinite`: cada página se agrega al final de las filas cargadas al llegar al final de la lista. */
  pagination?: TablePagination
  searchKeys?: Array<Extract<keyof Item, string>>
}

type UseDataTableReturn<Item extends Record<string, unknown>, FetchData = undefined, ExtraData = unknown> = {
  clearFilter: () => void
  descriptor: TableDescriptor<FetchData>
  error: ErrorState | null
  extraData: ExtraData | null
  filterValue: string
  hasFilters: boolean
  hasMore: boolean
  isEmpty: boolean
  isLoading: boolean
  isLoadingMore: boolean
  isRemote: boolean
  items: Item[]
  loadMore: () => void
  page: number
  pageEnd: number
  pageStart: number
  pagination: TablePagination
  refresh: () => void
  rowsPerPage: number
  selectedKeys: Selection
  setFilterValue: (value: string) => void
  setPage: (value: number) => void
  setRowsPerPage: (value: number) => void
  setSelectedKeys: (value: Selection) => void
  setSortDescriptor: (value?: TableSortDescriptor) => void
  sortDescriptor?: TableSortDescriptor
  totalItems: number
  totalPages: number
}

function getSearchText<Item extends Record<string, unknown>>(item: Item, searchKeys?: Array<Extract<keyof Item, string>>) {
  const sourceValues = searchKeys?.length ? searchKeys.map(key => item[key]) : Object.values(item)
  return sourceValues
    .map(value => {
      if (value === null || value === undefined) {
        return ''
      }

      return String(value)
    })
    .join(' ')
    .toLowerCase()
}

function filterItems<Item extends Record<string, unknown>>(
  items: readonly Item[],
  filterValue: string,
  searchKeys?: Array<Extract<keyof Item, string>>
) {
  if (!filterValue.trim()) {
    return [...items]
  }

  const normalizedFilter = filterValue.trim().toLowerCase()

  return items.filter(item => {
    return getSearchText(item, searchKeys).includes(normalizedFilter)
  })
}

function compareUnknownValues(firstValue: unknown, secondValue: unknown) {
  if (firstValue === secondValue) {
    return 0
  }

  if (firstValue === null || firstValue === undefined) {
    return -1
  }

  if (secondValue === null || secondValue === undefined) {
    return 1
  }

  if (typeof firstValue === 'number' && typeof secondValue === 'number') {
    return firstValue - secondValue
  }

  return String(firstValue).localeCompare(String(secondValue))
}

function sortItems<Item extends Record<string, unknown>>(items: readonly Item[], sortDescriptor?: TableSortDescriptor) {
  if (!sortDescriptor?.column) {
    return [...items]
  }

  const directionFactor = sortDescriptor.direction === 'descending' ? -1 : 1

  return [...items].sort((firstItem, secondItem) => {
    const firstValue = firstItem[sortDescriptor.column as keyof Item]
    const secondValue = secondItem[sortDescriptor.column as keyof Item]
    return compareUnknownValues(firstValue, secondValue) * directionFactor
  })
}

function stableSerialize(value: unknown): string {
  if (value === undefined) {
    return 'undefined'
  }

  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value)
  }

  if (value instanceof Date) {
    return JSON.stringify(value.toISOString())
  }

  if (Array.isArray(value)) {
    return `[${value.map(item => stableSerialize(item)).join(',')}]`
  }

  const sortedEntries = Object.entries(value).sort(([firstKey], [secondKey]) => firstKey.localeCompare(secondKey))

  return `{${sortedEntries.map(([key, nestedValue]) => `${JSON.stringify(key)}:${stableSerialize(nestedValue)}`).join(',')}}`
}

function useStableSerializableValue<T>(value: T): T {
  const serializedValue = stableSerialize(value)
  const [stable, setStable] = useState({ serializedValue, value })

  // Ajuste durante el render (sin efecto ni ref): React vuelve a renderizar con el valor nuevo antes de pintar.
  if (stable.serializedValue !== serializedValue) {
    setStable({ serializedValue, value })
    return value
  }

  return stable.value
}

type TablePageResult<Item extends object, ExtraData> = ActionResult<TableResult<Item, ExtraData>>

function isPageSuccess<Item extends object, ExtraData>(
  result: TablePageResult<Item, ExtraData>
): result is SuccessState<TableResult<Item, ExtraData>> {
  return result.status === 'success'
}

function hasNextPage<Item extends object, ExtraData>(
  lastPage: TablePageResult<Item, ExtraData> | null | undefined,
  loadedPages: number,
  rowsPerPage: number
) {
  if (lastPage?.status !== 'success') return false
  if (lastPage.nextCursor !== undefined) return Boolean(lastPage.nextCursor)
  return lastPage.items.length > 0 && loadedPages * rowsPerPage < lastPage.total
}

// Al paginar por desplazamiento, una fila nueva al inicio repite en la página siguiente la última fila ya cargada.
function uniqueById<Item extends Record<string, unknown>>(items: Item[]) {
  const seenIds = new Set<unknown>()

  return items.filter(item => {
    if (item.id === undefined) return true
    if (seenIds.has(item.id)) return false
    seenIds.add(item.id)
    return true
  })
}

// Constante del módulo: un `[]` por defecto en los parámetros sería un arreglo nuevo en cada render.
const noLocalItems: never[] = []
const SEARCH_DEBOUNCE_MS = 300

export function useDataTable<Item extends Record<string, unknown>, FetchData = undefined, ExtraData = unknown>({
  fetchAction,
  fetchData,
  initialRowsPerPage = 10,
  initialSortDescriptor,
  localItems = noLocalItems,
  pagination = 'pages',
  searchKeys,
}: UseDataTableOptions<Item, FetchData, ExtraData>): UseDataTableReturn<Item, FetchData, ExtraData> {
  const isInfinite = pagination === 'infinite'
  const [filterValue, setFilterValueState] = useState('')
  const [page, setPageState] = useState(1)
  const [rowsPerPage, setRowsPerPageState] = useState(initialRowsPerPage)
  const [sortDescriptor, setSortDescriptorState] = useState<TableSortDescriptor | undefined>(initialSortDescriptor)
  const [selectedKeys, setSelectedKeys] = useState<Selection>(() => new Set())
  const debouncedFilterValue = useDebouncedValue(filterValue, SEARCH_DEBOUNCE_MS)
  const stableFetchData = useStableSerializableValue(fetchData)
  const [pageFetchData, setPageFetchData] = useState(stableFetchData)

  if (pageFetchData !== stableFetchData) {
    setPageFetchData(stableFetchData)
    setPageState(1)
  }

  // En carga continua, `page` cuenta las páginas locales mostradas y el descriptor identifica solo la consulta.
  const descriptorPage = isInfinite ? 1 : page
  const descriptor = useMemo<TableDescriptor<FetchData>>(
    () => ({
      fetchData: stableFetchData,
      filterValue: debouncedFilterValue,
      page: descriptorPage,
      rowsPerPage,
      sortDescriptor,
    }),
    [debouncedFilterValue, descriptorPage, rowsPerPage, sortDescriptor, stableFetchData]
  )

  const fetchPage = async ([, , currentDescriptor]: TableCacheKey<FetchData>) => {
    if (!fetchAction) {
      throw new Error('Table fetch action is not configured')
    }

    return fetchAction(currentDescriptor)
  }

  const remote = useSWR(fetchAction && !isInfinite ? createTableCacheKey(fetchAction, descriptor) : null, fetchPage, {
    keepPreviousData: true,
  })

  const infinite = useSWRInfinite(
    (index, previousPage: TablePageResult<Item, ExtraData> | null) => {
      if (!fetchAction || !isInfinite || (index > 0 && !hasNextPage(previousPage, index, rowsPerPage))) return null
      const cursor = index > 0 && previousPage?.status === 'success' ? previousPage.nextCursor : undefined
      return createTableCacheKey(fetchAction, {
        ...descriptor,
        page: cursor === undefined ? index + 1 : 1,
        ...(cursor ? { cursor } : {}),
      })
    },
    fetchPage,
    { revalidateFirstPage: false, revalidateOnMount: true }
  )
  const revalidateInfinite = infinite.mutate

  useEffect(
    () => (fetchAction && isInfinite ? registerInfiniteTable(fetchAction, () => revalidateInfinite()) : undefined),
    [fetchAction, isInfinite, revalidateInfinite]
  )

  const remoteResults = isInfinite ? (infinite.data ?? []) : remote.data ? [remote.data] : []
  const remoteSuccesses = remoteResults.filter(isPageSuccess)
  const firstRemoteSuccess = remoteSuccesses[0]
  const lastRemoteSuccess = remoteSuccesses.at(-1)
  const remoteFailure = remoteResults.find(result => result.status === 'error')
  const remoteFetchError = isInfinite ? infinite.error : remote.error
  const remoteError: ErrorState | null =
    remoteFailure?.status === 'error'
      ? remoteFailure
      : remoteFetchError
        ? {
            status: 'error',
            message: remoteFetchError instanceof Error ? remoteFetchError.message : 'Unknown table error',
          }
        : null

  const localFilteredItems = useMemo(() => {
    if (fetchAction) {
      return []
    }

    return filterItems(localItems, debouncedFilterValue, searchKeys)
  }, [debouncedFilterValue, fetchAction, localItems, searchKeys])

  const localSortedItems = useMemo(() => {
    if (fetchAction) {
      return []
    }

    return sortItems(localFilteredItems, sortDescriptor)
  }, [fetchAction, localFilteredItems, sortDescriptor])

  const localPaginatedItems = useMemo(() => {
    if (fetchAction) {
      return []
    }

    const startIndex = isInfinite ? 0 : (page - 1) * rowsPerPage
    return localSortedItems.slice(startIndex, page * rowsPerPage)
  }, [fetchAction, isInfinite, localSortedItems, page, rowsPerPage])

  const infiniteItems = useMemo(
    () => uniqueById((infinite.data ?? []).filter(isPageSuccess).flatMap(result => result.items)),
    [infinite.data]
  )
  const remoteItems = isInfinite ? infiniteItems : (remoteSuccesses[0]?.items ?? [])
  const items = fetchAction ? remoteItems : localPaginatedItems
  const totalItems = fetchAction
    ? ((isInfinite && firstRemoteSuccess?.nextCursor !== undefined ? firstRemoteSuccess.total : lastRemoteSuccess?.total) ?? 0)
    : localSortedItems.length
  const totalPages = Math.max(1, Math.ceil(totalItems / rowsPerPage))
  const normalizedPage = fetchAction && isInfinite ? remoteSuccesses.length : Math.min(page, totalPages)
  const pageStart = totalItems === 0 ? 0 : isInfinite ? 1 : (normalizedPage - 1) * rowsPerPage + 1
  const pageEnd = isInfinite ? items.length : totalItems === 0 ? 0 : Math.min(normalizedPage * rowsPerPage, totalItems)
  const hasMore =
    isInfinite && (fetchAction ? hasNextPage(remoteResults.at(-1), remoteResults.length, rowsPerPage) : items.length < totalItems)
  const isLoadingMore = Boolean(fetchAction) && isInfinite && infinite.data !== undefined && infinite.size > infinite.data.length

  useEffect(() => {
    if (page > totalPages) {
      setPageState(totalPages)
    }
  }, [page, totalPages])

  const setFilterValue = (value: string) => {
    startTransition(() => {
      setFilterValueState(value)
      setPageState(1)
    })
  }

  const clearFilter = () => {
    startTransition(() => {
      setFilterValueState('')
      setPageState(1)
    })
  }

  const setPage = (value: number) => {
    startTransition(() => {
      setPageState(Math.max(1, value))
    })
  }

  const setRowsPerPage = (value: number) => {
    startTransition(() => {
      setRowsPerPageState(Math.max(1, value))
      setPageState(1)
    })
  }

  const setSortDescriptor = (value?: TableSortDescriptor) => {
    startTransition(() => {
      setSortDescriptorState(value)
      setPageState(1)
    })
  }

  const loadMore = () => {
    if (!hasMore) {
      return
    }

    if (!fetchAction) {
      startTransition(() => {
        setPageState(current => current + 1)
      })
      return
    }

    // React Aria vuelve a llamar a onLoadMore mientras la página anterior sigue cargando.
    if (!infinite.isValidating && infinite.size === remoteResults.length) {
      void infinite.setSize(infinite.size + 1)
    }
  }

  const refresh = () => {
    void (isInfinite ? infinite.mutate() : remote.mutate())
  }

  return {
    clearFilter,
    descriptor,
    error: remoteError,
    extraData: fetchAction ? ((lastRemoteSuccess?.extraData ?? null) as ExtraData | null) : null,
    filterValue,
    hasFilters: filterValue.trim().length > 0,
    hasMore,
    isEmpty: items.length === 0,
    isLoading: fetchAction ? (isInfinite ? infinite.isLoading || infinite.isValidating : remote.isLoading || remote.isValidating) : false,
    isLoadingMore,
    isRemote: Boolean(fetchAction),
    items,
    loadMore,
    page: normalizedPage,
    pageEnd,
    pageStart,
    pagination,
    refresh,
    rowsPerPage,
    selectedKeys,
    setFilterValue,
    setPage,
    setRowsPerPage,
    setSelectedKeys,
    setSortDescriptor,
    sortDescriptor,
    totalItems,
    totalPages,
  }
}

export type { UseDataTableOptions, UseDataTableReturn }
