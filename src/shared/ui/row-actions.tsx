import { DropdownResponsive } from '@/shared/ui/dropdown/dropdown-responsive'
import AppIcon from '@/shared/ui/icon/app-icon'
import { type AppIconName, appIcons } from '@/shared/ui/icon/catalog'

export type RowAction = {
  icon: AppIconName
  id: string
  isDanger?: boolean
  label: string
  onAction: () => void
}

export type RowActionsProps = {
  actions?: RowAction[]
  /** Nombre del registro para los lectores de pantalla: "Acciones para {label}". */
  label: string
  onEdit?: () => void
}

export function RowActions({ actions = [], label, onEdit }: RowActionsProps) {
  const items: RowAction[] = onEdit ? [{ icon: appIcons.action.edit, id: 'edit', label: 'Editar', onAction: onEdit }, ...actions] : actions

  if (items.length === 0) {
    return null
  }

  return (
    <div className="flex justify-end">
      <DropdownResponsive
        ariaLabel={`Acciones para ${label}`}
        panelClassName="min-w-40 p-1"
        renderTrigger={() => <AppIcon icon={appIcons.action.more} size={16} />}
        size="sm"
        sections={[
          {
            key: 'actions',
            items: items.map(action => ({
              color: action.isDanger ? 'danger' : 'default',
              icon: action.icon,
              iconSize: 14,
              key: action.id,
              label: action.label,
              onPress: action.onAction,
            })),
          },
        ]}
        triggerClassName="flex size-8 items-center justify-center rounded-(--radius) text-muted transition-colors hover:bg-content2 hover:text-foreground"
      />
    </div>
  )
}
