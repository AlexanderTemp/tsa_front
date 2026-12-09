import { Button, Chip, Collection, ListBox, ListBoxLoadMoreItem, SearchField, Spinner } from '@heroui/react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { UseDataTableReturn } from '@/shared/hooks/use-data-table'
import { formatDate } from '@/shared/lib/format-date'
import { getPersonInitials } from '@/shared/lib/person-name'
import { formatRelativeTime } from '@/shared/lib/relative-time'
import { DataTableRefreshButton } from '@/shared/ui/data-table'
import { DataTablePagination } from '@/shared/ui/data-table-pagination'
import { SelectField } from '@/shared/ui/form/select-field'
import AppIcon from '@/shared/ui/icon/app-icon'
import { type AppIconName, appIcons } from '@/shared/ui/icon/catalog'
import type { RowAction } from '@/shared/ui/row-actions'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'

export type InboxFolder = {
  id: string
  label: string
  icon: AppIconName
  count?: number
}

/** @public */
export type InboxEntry = {
  sender: string
  subject: string
  preview?: string
  date: string | Date
  isUnread?: boolean
  labels?: string[]
}

type InboxTableState<Item extends Record<string, unknown>> = Pick<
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
  | 'setFilterValue'
  | 'setPage'
  | 'totalItems'
  | 'totalPages'
>

export type InboxProps<Item extends Record<string, unknown>> = {
  ariaLabel: string
  /** La carpeta viaja en `fetchData` de `useDataTable`, como cualquier filtro. */
  table: InboxTableState<Item>
  entry: (item: Item) => InboxEntry
  renderDetail: (item: Item) => ReactNode
  actions?: (item: Item) => RowAction[]
  folders?: InboxFolder[]
  folder?: string
  onFolderChange?: (folder: string) => void
  onOpen?: (item: Item) => void
  emptyContent?: ReactNode
  getItemId?: (item: Item) => string
  searchPlaceholder?: string
  /** `plain`: sin borde ni alto propio; ocupa el alto disponible, para páginas con `layout: 'full'`. */
  variant?: 'card' | 'plain'
}

const recentMs = 6 * 24 * 60 * 60 * 1000

function formatEntryDate(date: string | Date) {
  const time = new Date(date).getTime()
  return Date.now() - time < recentMs ? formatRelativeTime(time) : formatDate(date)
}

function SenderAvatar({ name }: { name: string }) {
  const [first, second] = name.split(' ')
  return (
    <span className="app-avatar flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-foreground">
      {getPersonInitials(first, second)}
    </span>
  )
}

function Labels({ labels }: { labels?: string[] }) {
  if (!labels?.length) return null

  return (
    <div className="flex flex-wrap gap-1">
      {labels.map(label => (
        <Chip key={label} size="sm" variant="soft">
          {label}
        </Chip>
      ))}
    </div>
  )
}

function FolderList({
  folder,
  folders,
  onFolderChange,
}: Required<Pick<InboxProps<never>, 'folders' | 'onFolderChange'>> & { folder?: string }) {
  return (
    <nav aria-label="Carpetas" className="flex flex-col gap-0.5 p-2">
      {folders.map(item => {
        const isActive = item.id === folder
        return (
          <button
            aria-current={isActive ? 'page' : undefined}
            className={`flex h-9 items-center gap-2.5 rounded-(--radius) px-2.5 text-left text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
              isActive ? 'bg-primary/10 font-medium text-primary' : 'text-foreground hover:bg-content2'
            }`}
            key={item.id}
            onClick={() => onFolderChange(item.id)}
            type="button"
          >
            <AppIcon className={isActive ? 'text-primary' : 'text-muted'} icon={item.icon} size={18} />
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
            {item.count ? <span className="text-xs font-semibold tabular-nums">{item.count}</span> : null}
          </button>
        )
      })}
    </nav>
  )
}

function EntryDetail({
  actions,
  entry,
  onBack,
  children,
}: {
  actions: RowAction[]
  entry: InboxEntry
  onBack: () => void
  children: ReactNode
}) {
  return (
    <>
      <header className="flex flex-col gap-3 border-b border-separator p-4">
        <div className="flex items-center gap-1">
          <Button aria-label="Volver a la lista" className="@3xl:hidden" isIconOnly onPress={onBack} size="sm" variant="ghost">
            <AppIcon icon={appIcons.action.back} size={18} />
          </Button>
          <div className="ml-auto flex items-center gap-1">
            {actions.map(action => (
              <AppTooltip content={action.label} key={action.id} placement="bottom">
                <Button
                  aria-label={action.label}
                  className={action.isDanger ? 'text-danger' : undefined}
                  isIconOnly
                  onPress={() => void action.onAction()}
                  size="sm"
                  variant="ghost"
                >
                  <AppIcon icon={action.icon} size={18} />
                </Button>
              </AppTooltip>
            ))}
          </div>
        </div>
        <h2 className="text-lg font-semibold leading-snug text-foreground">{entry.subject}</h2>
        <div className="flex items-center gap-3">
          <SenderAvatar name={entry.sender} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">{entry.sender}</p>
            <p className="text-xs text-muted">{formatDate(entry.date, { withTime: true })}</p>
          </div>
        </div>
        <Labels labels={entry.labels} />
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto p-4 text-sm leading-relaxed text-foreground">{children}</div>
    </>
  )
}

const defaultGetItemId = (item: Record<string, unknown>) => String(item.id)

export function Inbox<Item extends Record<string, unknown>>({
  actions,
  ariaLabel,
  emptyContent = 'No hay elementos en esta carpeta.',
  entry,
  folder,
  folders,
  getItemId = defaultGetItemId,
  onFolderChange,
  onOpen,
  renderDetail,
  searchPlaceholder = 'Buscar…',
  table,
  variant = 'card',
}: InboxProps<Item>) {
  const [selected, setSelected] = useState<Item | null>(null)
  const [selectedFolder, setSelectedFolder] = useState(folder)
  const listRef = useRef<HTMLDivElement>(null)

  // biome-ignore lint/correctness/useExhaustiveDependencies: otra carpeta, búsqueda o página se muestran desde el inicio.
  useEffect(() => {
    listRef.current?.scrollTo({ top: 0 })
  }, [table.descriptor])

  if (selectedFolder !== folder) {
    setSelectedFolder(folder)
    setSelected(null)
  }

  const selectedId = selected ? getItemId(selected) : null
  // El detalle muestra la versión de la lista, que se actualiza al recargar (por ejemplo, tras marcarlo como leído).
  const current = selectedId ? (table.items.find(item => getItemId(item) === selectedId) ?? null) : null

  if (selected && !current && !table.isLoading) {
    setSelected(null)
  }
  const hasFolders = Boolean(folders?.length && onFolderChange)

  const open = (item: Item) => {
    setSelected(item)
    onOpen?.(item)
  }

  const renderListBody = () => {
    // En carga continua, el error de una página siguiente se muestra en el pie, debajo de los elementos ya cargados.
    if (table.error && (table.pagination === 'pages' || table.items.length === 0)) {
      return <p className="p-6 text-center text-sm text-danger">{table.error.message}</p>
    }

    if (table.items.length === 0) {
      return table.isLoading ? (
        <div className="flex justify-center p-8">
          <Spinner />
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 p-8 text-center text-sm text-muted">
          <AppIcon icon={appIcons.inbox.empty} size={28} />
          {emptyContent}
        </div>
      )
    }

    return (
      <ListBox
        aria-label={ariaLabel}
        // Sin overflow-clip: el centinela de carga continua, sin alto, queda justo fuera del borde inferior y el recorte lo ocultaría.
        className="gap-0 overflow-visible p-0"
        onSelectionChange={keys => {
          const [key] = keys === 'all' ? [] : [...keys]
          const item = table.items.find(candidate => getItemId(candidate) === key)
          if (item) open(item)
        }}
        selectedKeys={selectedId ? [selectedId] : []}
        selectionMode="single"
      >
        <Collection items={table.items}>
          {item => {
            const summary = entry(item)
            const id = getItemId(item)
            return (
              <ListBox.Item
                className="flex w-full items-start gap-3 rounded-none border-b border-separator px-3 py-3 data-[selected=true]:bg-primary/10"
                id={id}
                key={id}
                textValue={`${summary.sender} ${summary.subject}`}
              >
                <SenderAvatar name={summary.sender} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span
                      className={`min-w-0 flex-1 truncate text-sm ${summary.isUnread ? 'font-semibold text-foreground' : 'text-foreground'}`}
                    >
                      {summary.sender}
                    </span>
                    <span className="shrink-0 text-xs text-muted tabular-nums">{formatEntryDate(summary.date)}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {summary.isUnread ? (
                      <span aria-label="Sin leer" className="size-2 shrink-0 rounded-full bg-primary" role="img" />
                    ) : null}
                    <span className={`truncate text-sm ${summary.isUnread ? 'font-semibold text-foreground' : 'text-foreground/90'}`}>
                      {summary.subject}
                    </span>
                  </div>
                  {summary.preview ? <p className="mt-0.5 line-clamp-2 text-xs text-muted">{summary.preview}</p> : null}
                  {summary.labels?.length ? (
                    <div className="mt-1.5">
                      <Labels labels={summary.labels} />
                    </div>
                  ) : null}
                </div>
              </ListBox.Item>
            )
          }}
        </Collection>
        {table.hasMore ? (
          <ListBoxLoadMoreItem className="flex justify-center p-3" isLoading={table.isLoadingMore} onLoadMore={table.loadMore}>
            <Spinner color="current" size="sm" />
          </ListBoxLoadMoreItem>
        ) : null}
      </ListBox>
    )
  }

  return (
    <div
      className={
        variant === 'plain'
          ? '@container flex min-h-0 flex-1 flex-col'
          : '@container overflow-hidden rounded-(--radius) border border-separator bg-content1'
      }
    >
      <div className={`flex min-h-120 ${variant === 'plain' ? 'flex-1' : 'h-[min(760px,calc(100dvh-13rem))]'}`}>
        {hasFolders && folders && onFolderChange ? (
          <aside className="hidden w-56 shrink-0 flex-col border-r border-separator @5xl:flex">
            <FolderList folder={folder} folders={folders} onFolderChange={onFolderChange} />
          </aside>
        ) : null}

        <section
          aria-label={ariaLabel}
          className={`min-w-0 flex-col border-separator bg-content1 @3xl:flex @3xl:w-80 @3xl:shrink-0 @3xl:border-r @5xl:w-96 ${current ? 'hidden' : 'flex w-full'}`}
        >
          <div className="flex flex-col gap-2 border-b border-separator p-3">
            {hasFolders && folders && onFolderChange ? (
              <SelectField
                ariaLabel="Carpeta"
                className="w-full @5xl:hidden"
                onChange={onFolderChange}
                options={folders.map(item => ({ id: item.id, label: item.count ? `${item.label} (${item.count})` : item.label }))}
                value={folder ?? ''}
              />
            ) : null}
            <div className="flex items-center gap-2">
              <SearchField
                aria-label={`Buscar en ${ariaLabel.toLowerCase()}`}
                className="min-w-0 flex-1"
                onChange={table.setFilterValue}
                value={table.filterValue}
                variant="secondary"
              >
                <SearchField.Group>
                  <SearchField.SearchIcon />
                  <SearchField.Input className="w-full" placeholder={searchPlaceholder} />
                  <SearchField.ClearButton />
                </SearchField.Group>
              </SearchField>
              {table.isRemote ? <DataTableRefreshButton table={table} /> : null}
            </div>
          </div>

          <div aria-busy={table.isLoading} className="min-h-0 flex-1 overflow-y-auto" ref={listRef}>
            {renderListBody()}
          </div>

          {table.totalItems > 0 ? (
            <footer className="border-t border-separator p-2">
              <DataTablePagination layout="stacked" table={table} />
            </footer>
          ) : null}
        </section>

        <section aria-label="Detalle" className={`min-w-0 flex-1 flex-col @3xl:flex bg-content1/60 ${current ? 'flex' : 'hidden'}`}>
          {current ? (
            <EntryDetail actions={actions?.(current) ?? []} entry={entry(current)} onBack={() => setSelected(null)}>
              {renderDetail(current)}
            </EntryDetail>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-sm text-muted">
              <AppIcon icon={appIcons.inbox.inbox} size={32} />
              Selecciona un elemento para ver su contenido.
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
