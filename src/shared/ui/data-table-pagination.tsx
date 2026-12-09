import { Button, Pagination } from '@heroui/react'
import type { UseDataTableReturn } from '@/shared/hooks/use-data-table'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'

type DataTablePaginationProps<Item extends Record<string, unknown>, FetchData = undefined, ExtraData = unknown> = {
  table: Pick<
    UseDataTableReturn<Item, FetchData, ExtraData>,
    'error' | 'page' | 'pageEnd' | 'pageStart' | 'pagination' | 'refresh' | 'setPage' | 'totalItems' | 'totalPages'
  >
  layout?: 'row' | 'stacked'
}

function getVisiblePages(page: number, totalPages: number) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_value, index) => index + 1)
  }

  const pages: Array<number | 'ellipsis'> = [1]

  if (page > 3) {
    pages.push('ellipsis')
  }

  const start = Math.max(2, page - 1)
  const end = Math.min(totalPages - 1, page + 1)

  for (let currentPage = start; currentPage <= end; currentPage += 1) {
    pages.push(currentPage)
  }

  if (page < totalPages - 2) {
    pages.push('ellipsis')
  }

  pages.push(totalPages)
  return pages
}

export function DataTablePagination<Item extends Record<string, unknown>, FetchData = undefined, ExtraData = unknown>({
  layout = 'row',
  table,
}: DataTablePaginationProps<Item, FetchData, ExtraData>) {
  if (table.pagination === 'infinite') {
    return (
      <div
        className={`flex items-center gap-2 text-muted ${layout === 'stacked' ? 'flex-col text-xs' : 'flex-wrap justify-between text-sm'}`}
      >
        <span aria-live="polite">
          {table.pageEnd} de {table.totalItems} resultados
        </span>
        {table.error && table.pageEnd > 0 ? (
          <span className="flex items-center gap-2" role="alert">
            <span className="text-danger">{table.error.message}</span>
            <Button onPress={table.refresh} size="sm" variant="secondary">
              <AppIcon icon={appIcons.action.refresh} size={16} />
              Reintentar
            </Button>
          </span>
        ) : null}
      </div>
    )
  }

  const pages = getVisiblePages(table.page, table.totalPages)

  return (
    <Pagination aria-label="Paginación" className={layout === 'stacked' ? 'flex-col items-center gap-1.5' : undefined}>
      <Pagination.Summary className={layout === 'stacked' ? 'text-xs' : undefined}>
        {table.pageStart} a {table.pageEnd} de {table.totalItems} resultados
      </Pagination.Summary>

      <Pagination.Content>
        <Pagination.Item>
          <Pagination.Previous
            aria-label="Página anterior"
            className="w-9 px-0 md:w-8"
            isDisabled={table.page <= 1}
            onPress={() => table.setPage(table.page - 1)}
          >
            <Pagination.PreviousIcon />
          </Pagination.Previous>
        </Pagination.Item>

        {pages.map((pageItem, index) => {
          if (pageItem === 'ellipsis') {
            const previousPage = pages[index - 1] ?? 'start'
            const nextPage = pages[index + 1] ?? 'end'

            return (
              <Pagination.Item key={`ellipsis-${previousPage}-${nextPage}`}>
                <Pagination.Ellipsis />
              </Pagination.Item>
            )
          }

          return (
            <Pagination.Item key={pageItem}>
              <Pagination.Link isActive={pageItem === table.page} onPress={() => table.setPage(pageItem)}>
                {pageItem}
              </Pagination.Link>
            </Pagination.Item>
          )
        })}

        <Pagination.Item>
          <Pagination.Next
            aria-label="Página siguiente"
            className="w-9 px-0 md:w-8"
            isDisabled={table.page >= table.totalPages}
            onPress={() => table.setPage(table.page + 1)}
          >
            <Pagination.NextIcon />
          </Pagination.Next>
        </Pagination.Item>
      </Pagination.Content>
    </Pagination>
  )
}

export type { DataTablePaginationProps }
