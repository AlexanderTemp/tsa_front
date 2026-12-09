import type { ActionResult } from './action.types'

/** @public */
export type TableSortDirection = 'ascending' | 'descending'

export type TableSortDescriptor = {
  column: string
  direction: TableSortDirection
}

export type TableDescriptor<FetchData = undefined> = {
  page: number
  rowsPerPage: number
  filterValue: string
  cursor?: string
  sortDescriptor?: TableSortDescriptor
  fetchData?: FetchData
}

export type TableResult<Item extends object, ExtraData = unknown> = {
  items: Item[]
  total: number
  nextCursor?: string | null
  extraData?: ExtraData
}

export type TableFetchAction<Item extends object, FetchData = undefined, ExtraData = unknown> = {
  (descriptor: TableDescriptor<FetchData>): Promise<ActionResult<TableResult<Item, ExtraData>>>
  readonly cacheKey: string
}

export type TableCacheTarget = {
  readonly cacheKey: string
}
