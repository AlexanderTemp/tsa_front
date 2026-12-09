import { Button, Checkbox, Popover } from '@heroui/react'
import { Button as AriaButton, DropIndicator, GridList, GridListItem, useDragAndDrop } from 'react-aria-components'
import { moveColumns } from '@/shared/lib/table-columns'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'

export type DataTableColumnOption = { id: string; label: string }

type DataTableColumnsMenuProps = {
  columns: DataTableColumnOption[]
  hidden: ReadonlySet<string>
  isCustomized: boolean
  lockedIds: ReadonlySet<string>
  onChange: (order: string[], hidden: ReadonlySet<string>) => void
  onReset: () => void
}

export function DataTableColumnsMenu({ columns, hidden, isCustomized, lockedIds, onChange, onReset }: DataTableColumnsMenuProps) {
  const order = columns.map(column => column.id)
  const visibleCount = order.filter(id => !hidden.has(id)).length
  const isToggleable = (id: string) => !lockedIds.has(id) && (hidden.has(id) || visibleCount > 1)
  const toggle = (id: string) => {
    if (!isToggleable(id)) return
    const next = new Set(hidden)
    if (!next.delete(id)) next.add(id)
    onChange(order, next)
  }

  const { dragAndDropHooks } = useDragAndDrop<DataTableColumnOption>({
    getItems: keys => [...keys].map(key => ({ 'text/plain': columns.find(column => column.id === key)?.label ?? String(key) })),
    onReorder: event => {
      const position = event.target.dropPosition === 'after' ? 'after' : 'before'
      onChange(moveColumns(order, [...event.keys].map(String), String(event.target.key), position), hidden)
    },
    renderDropIndicator: target => (
      <DropIndicator
        className={({ isDropTarget }) => `mx-2 h-0.5 rounded-full outline-none ${isDropTarget ? 'bg-primary' : 'bg-transparent'}`}
        target={target}
      />
    ),
  })

  return (
    <Popover>
      <AppTooltip content="Columnas" placement="top">
        <Button aria-label="Columnas" className="rounded-(--field-radius)! border border-(--field-border)" isIconOnly variant="secondary">
          <AppIcon icon={appIcons.layout.columns} size={18} />
        </Button>
      </AppTooltip>
      <Popover.Content className="w-72" placement="bottom end">
        <Popover.Dialog>
          <div className="flex flex-col gap-2 p-3">
            <div className="flex min-h-8 items-center justify-between gap-2 pl-2">
              <Popover.Heading className="text-sm font-semibold text-foreground">Columnas</Popover.Heading>
              {isCustomized ? (
                <Button onPress={onReset} size="sm" variant="ghost">
                  Restablecer
                </Button>
              ) : null}
            </div>
            <GridList
              aria-label="Columnas visibles"
              className="flex max-h-80 flex-col overflow-y-auto outline-none"
              dragAndDropHooks={dragAndDropHooks}
              items={columns}
              onAction={key => toggle(String(key))}
            >
              {column => (
                <GridListItem
                  className={({ isDragging, isFocusVisible }) =>
                    `flex cursor-default items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-foreground outline-none transition-colors hover:bg-content2/70 ${
                      isFocusVisible ? 'shadow-[inset_0_0_0_2px_var(--focus)]' : ''
                    } ${isDragging ? 'opacity-40' : ''}`
                  }
                  id={column.id}
                  textValue={column.label}
                >
                  <AriaButton
                    aria-label={`Mover ${column.label}`}
                    className="flex shrink-0 cursor-grab items-center rounded text-muted outline-none hover:text-foreground data-focus-visible:shadow-[0_0_0_2px_var(--focus)]"
                    slot="drag"
                  >
                    <AppIcon icon={appIcons.layout.reorder} size={16} />
                  </AriaButton>
                  <Checkbox
                    aria-label={`Mostrar ${column.label}`}
                    isDisabled={!isToggleable(column.id)}
                    isSelected={!hidden.has(column.id)}
                    onChange={() => toggle(column.id)}
                  >
                    <Checkbox.Content>
                      <Checkbox.Control>
                        <Checkbox.Indicator />
                      </Checkbox.Control>
                    </Checkbox.Content>
                  </Checkbox>
                  <span className="min-w-0 flex-1 truncate">{column.label}</span>
                </GridListItem>
              )}
            </GridList>
            <p className="px-2 pb-1 text-xs text-muted">Arrastra una columna para cambiar su posición.</p>
          </div>
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  )
}
