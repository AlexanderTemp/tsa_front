import { Button, SearchField, Spinner, Table } from '@heroui/react'
import { type ReactNode, useEffect, useRef } from 'react'
import { uiText } from '@/shared/config/ui-text'
import type { UseDataTableReturn } from '@/shared/hooks/use-data-table'
import { useOwnerSource } from '@/shared/lib/dev-source'
import { formatDate } from '@/shared/lib/format-date'
import { resolveTableColumns } from '@/shared/lib/table-columns'
import { preferencesActions, usePreferencesSelector } from '@/shared/stores/preferences.store'
import { DataTableColumnsMenu } from '@/shared/ui/data-table-columns'
import { DataTablePagination } from '@/shared/ui/data-table-pagination'
import { DevSourceButton } from '@/shared/ui/dev-source-button'
import AppIcon from '@/shared/ui/icon/app-icon'
import { type AppIconName, appIcons } from '@/shared/ui/icon/catalog'
import { RowActions, type RowActionsProps } from '@/shared/ui/row-actions'
import { StatusChip } from '@/shared/ui/status-chip'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'

type ColumnLayout = {
  allowsSorting?: boolean
  isRowHeader?: boolean
  minWidth?: number
}

export type DataTableColumn<Item extends object> = ColumnLayout &
  (
    | { type?: undefined; id: string; header: ReactNode; cell: (item: Item) => ReactNode }
    | { type: 'status'; id?: string; header?: ReactNode; isActive: (item: Item) => boolean; extra?: (item: Item) => ReactNode }
    | { type: 'date'; id: string; header: ReactNode; value: (item: Item) => string | Date | null | undefined; withTime?: boolean }
    | { type: 'actions'; id?: string; actions: (item: Item) => RowActionsProps }
  )

type ResolvedColumn<Item extends object> = ColumnLayout & {
  cell: (item: Item) => ReactNode
  header: ReactNode
  id: string
  isFixed?: boolean
  label: string
}

function resolveColumn<Item extends object>(column: DataTableColumn<Item>): ResolvedColumn<Item> {
  const { allowsSorting, isRowHeader } = column

  switch (column.type) {
    case 'status':
      return {
        allowsSorting,
        id: column.id ?? 'status',
        header: column.header ?? 'Estado',
        label: typeof column.header === 'string' ? column.header : 'Estado',
        minWidth: column.minWidth ?? 150,
        cell: item => (
          <div className="flex flex-wrap items-center gap-1">
            <StatusChip isActive={column.isActive(item)} />
            {column.extra?.(item)}
          </div>
        ),
      }
    case 'date':
      return {
        allowsSorting,
        id: column.id,
        header: column.header,
        label: typeof column.header === 'string' ? column.header : column.id,
        minWidth: column.minWidth ?? (column.withTime ? 160 : 120),
        cell: item => <span className="tabular-nums">{formatDate(column.value(item), { withTime: column.withTime })}</span>,
      }
    case 'actions':
      return {
        id: column.id ?? 'actions',
        header: <span className="sr-only">Acciones</span>,
        isFixed: true,
        label: 'Acciones',
        minWidth: column.minWidth ?? 64,
        cell: item => <RowActions {...column.actions(item)} />,
      }
    default:
      return {
        allowsSorting,
        id: column.id,
        header: column.header,
        isRowHeader,
        label: typeof column.header === 'string' ? column.header : column.id,
        minWidth: column.minWidth,
        cell: column.cell,
      }
  }
}

export function CellStack({
  isSecondaryMono,
  primary,
  secondary,
}: {
  isSecondaryMono?: boolean
  primary: ReactNode
  secondary?: ReactNode
}) {
  return (
    <div className="flex min-w-0 flex-col">
      <span className="truncate font-medium text-foreground">{primary}</span>
      {secondary ? <span className={`truncate text-xs text-muted ${isSecondaryMono ? 'font-mono' : ''}`}>{secondary}</span> : null}
    </div>
  )
}

export function DataTableRefreshButton({
  table,
}: {
  table: Pick<UseDataTableReturn<Record<string, unknown>, unknown, unknown>, 'isLoading' | 'isLoadingMore' | 'refresh'>
}) {
  const isRefreshing = table.isLoading && !table.isLoadingMore

  return (
    <AppTooltip content="Actualizar" placement="top">
      <Button
        aria-label="Actualizar"
        className="shrink-0 rounded-(--field-radius)! border border-(--field-border)"
        isIconOnly
        isPending={isRefreshing}
        onPress={table.refresh}
        variant="secondary"
      >
        <AppIcon className={isRefreshing ? 'motion-safe:animate-spin' : undefined} icon={appIcons.action.refresh} size={18} />
      </Button>
    </AppTooltip>
  )
}

type DataTableState<Item extends Record<string, unknown>> = Pick<
  UseDataTableReturn<Item, unknown, unknown>,
  | 'descriptor'
  | 'error'
  | 'filterValue'
  | 'hasMore'
  | 'isLoading'
  | 'isLoadingMore'
  | 'isRemote'
  | 'items'
  | 'loadMore'
  | 'page'
  | 'pageEnd'
  | 'pageStart'
  | 'pagination'
  | 'refresh'
  | 'selectedKeys'
  | 'setFilterValue'
  | 'setPage'
  | 'setSelectedKeys'
  | 'setSortDescriptor'
  | 'sortDescriptor'
  | 'totalItems'
  | 'totalPages'
>

/** @public */
export type DataTableToolbarAction = {
  icon?: AppIconName
  id: string
  isDisabled?: boolean
  label: string
  onPress: () => void
}

export type DataTableProps<Item extends Record<string, unknown>> = {
  ariaLabel: string
  columns: readonly DataTableColumn<NoInfer<Item>>[]
  createAction?: { isDisabled?: boolean; label: string; onPress: () => void }
  emptyContent?: ReactNode
  filters?: ReactNode
  isSearchable?: boolean
  searchPlaceholder?: string
  selectionMode?: 'none' | 'single' | 'multiple'
  table: DataTableState<Item>
  toolbarActions?: DataTableToolbarAction[]
}

function getRowId(item: Record<string, unknown>) {
  return item.id as string | number
}

function renderCell(content: ReactNode) {
  return content === null || content === undefined || content === '' ? <span className="text-muted">—</span> : content
}

export function DataTable<Item extends Record<string, unknown>>({
  ariaLabel,
  columns,
  createAction,
  emptyContent = uiText.dataTable.empty,
  filters,
  isSearchable = true,
  searchPlaceholder = 'Buscar…',
  selectionMode = 'none',
  table,
  toolbarActions = [],
}: DataTableProps<Item>) {
  const devSource = useOwnerSource()
  const scrollRef = useRef<HTMLDivElement>(null)
  const isInfinite = table.pagination === 'infinite'

  // biome-ignore lint/correctness/useExhaustiveDependencies: una búsqueda, un orden o un filtro nuevos se muestran desde el inicio.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [table.descriptor])

  const resolvedColumns = columns.map(column => resolveColumn(column))
  const configurableColumns = resolvedColumns.filter(column => !column.isFixed)
  const lockedIds = new Set(configurableColumns.filter(column => column.isRowHeader).map(column => column.id))
  const columnsPreference = usePreferencesSelector(snapshot => snapshot.preferences.tableColumns?.[ariaLabel])
  const { hidden, order } = resolveTableColumns(
    configurableColumns.map(column => column.id),
    columnsPreference,
    lockedIds
  )
  const columnsById = new Map(resolvedColumns.map(column => [column.id, column]))
  const isDefaultLayout = (nextOrder: readonly string[], nextHidden: ReadonlySet<string>) =>
    nextHidden.size === 0 && nextOrder.every((id, index) => id === configurableColumns[index]?.id)
  const visibleColumns = [
    ...order.filter(id => !hidden.has(id)).flatMap(id => columnsById.get(id) ?? []),
    ...resolvedColumns.filter(column => column.isFixed),
  ]
  const columnsMenu =
    configurableColumns.length > 1 ? (
      <DataTableColumnsMenu
        columns={order.flatMap(id => columnsById.get(id) ?? [])}
        hidden={hidden}
        isCustomized={!isDefaultLayout(order, hidden)}
        lockedIds={lockedIds}
        onChange={(nextOrder, nextHidden) =>
          preferencesActions.setTableColumns(
            ariaLabel,
            isDefaultLayout(nextOrder, nextHidden) ? null : { hidden: [...nextHidden], order: nextOrder }
          )
        }
        onReset={() => preferencesActions.setTableColumns(ariaLabel, null)}
      />
    ) : null

  const refreshButton = table.isRemote ? <DataTableRefreshButton table={table} /> : null

  const renderEmptyState = () => {
    if (table.isLoading) {
      return (
        <span className="inline-flex items-center gap-2">
          <Spinner color="current" size="sm" />
          {uiText.dataTable.loading}
        </span>
      )
    }

    if (table.error) {
      return (
        <div className="flex flex-col items-center gap-3" role="alert">
          <span className="text-danger">{table.error.message}</span>
          <Button onPress={table.refresh} size="sm" variant="secondary">
            <AppIcon icon={appIcons.action.refresh} size={16} />
            Reintentar
          </Button>
        </div>
      )
    }

    return emptyContent
  }

  const content = (
    <Table>
      <div className="flex flex-col gap-2 border-b border-separator p-3 md:flex-row md:items-center">
        {isSearchable ? (
          <SearchField
            aria-label={`Buscar en ${ariaLabel.toLowerCase()}`}
            className="min-w-0 md:flex-1"
            name="data-table-search"
            value={table.filterValue}
            variant="secondary"
            onChange={table.setFilterValue}
          >
            <SearchField.Group>
              <SearchField.SearchIcon />
              <SearchField.Input className="w-full" placeholder={searchPlaceholder} />
              <SearchField.ClearButton />
            </SearchField.Group>
          </SearchField>
        ) : null}

        {filters || refreshButton || columnsMenu || toolbarActions.length > 0 || createAction ? (
          <div className="flex flex-wrap items-center gap-2">
            {filters}
            {refreshButton}
            {columnsMenu}
            {toolbarActions.map(action => (
              <Button key={action.id} isDisabled={action.isDisabled} onPress={action.onPress} variant="secondary">
                {action.icon ? <AppIcon icon={action.icon} size={16} /> : null}
                {action.label}
              </Button>
            ))}
            {createAction ? (
              <Button isDisabled={createAction.isDisabled} onPress={createAction.onPress}>
                <AppIcon icon={appIcons.action.add} size={16} />
                {createAction.label}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* En carga continua la tabla se desplaza dentro de su contenedor: React Aria observa el final de la lista en él. */}
      <Table.ScrollContainer className={isInfinite ? 'max-h-[min(40rem,calc(100dvh-16rem))]' : undefined} ref={scrollRef}>
        <Table.Content
          aria-label={ariaLabel}
          className="min-w-160"
          selectedKeys={table.selectedKeys}
          selectionMode={selectionMode}
          sortDescriptor={table.sortDescriptor}
          onSelectionChange={table.setSelectedKeys}
          onSortChange={descriptor => {
            table.setSortDescriptor({
              column: String(descriptor.column),
              direction: descriptor.direction,
            })
          }}
        >
          <Table.Header className={isInfinite ? 'sticky top-0 z-10 bg-content1!' : undefined} columns={visibleColumns}>
            {column => (
              <Table.Column
                allowsSorting={column.allowsSorting}
                id={column.id}
                isRowHeader={column.isRowHeader}
                key={column.id}
                minWidth={column.minWidth}
              >
                {({ allowsSorting, sortDirection }) =>
                  allowsSorting ? (
                    <span className="table__sortable-column-header gap-2">
                      {column.header}
                      {/* HeroUI no dibuja el indicador: la columna ordenada muestra su dirección y el resto, que es ordenable. */}
                      {sortDirection ? (
                        <span className="table__sortable-column-indicator text-foreground" data-direction={sortDirection}>
                          <AppIcon icon={appIcons.layout.chevronUp} size={12} />
                        </span>
                      ) : (
                        <AppIcon className="shrink-0 opacity-50" icon={appIcons.layout.chevronUpDown} size={13} />
                      )}
                    </span>
                  ) : (
                    column.header
                  )
                }
              </Table.Column>
            )}
          </Table.Header>
          <Table.Body
            renderEmptyState={() => (
              <div className="flex min-h-36 items-center justify-center rounded-b-(--card-radius) px-4 py-8 text-center text-sm text-muted">
                {renderEmptyState()}
              </div>
            )}
          >
            <Table.Collection dependencies={[visibleColumns]} items={table.items}>
              {item => (
                <Table.Row columns={visibleColumns} id={getRowId(item)} key={String(getRowId(item))}>
                  {column => <Table.Cell key={column.id}>{renderCell(column.cell(item))}</Table.Cell>}
                </Table.Row>
              )}
            </Table.Collection>
            {table.hasMore && table.items.length > 0 ? (
              <Table.LoadMore isLoading={table.isLoadingMore} onLoadMore={table.loadMore}>
                <Table.LoadMoreContent>
                  <Spinner color="current" size="sm" />
                  {uiText.dataTable.loading}
                </Table.LoadMoreContent>
              </Table.LoadMore>
            ) : null}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>

      <Table.Footer>
        <DataTablePagination table={table} />
      </Table.Footer>
    </Table>
  )

  return import.meta.env.DEV ? (
    <div className="relative">
      {content}
      <DevSourceButton className="-right-2.5 -top-2.5" file={devSource} target="la tabla" />
    </div>
  ) : (
    content
  )
}
