import { GridList, GridListItem, useDragAndDrop } from 'react-aria-components'
import { type CatalogKind, catalogGroups, fieldCatalog } from '../core/field-catalog'
import type { FormBuilderProject } from '../core/file-plan'
import { addCatalogItem, catalogDragType } from './builder-canvas'
import { ContractFieldsPicker } from './contract-fields-picker'
import { DevIcon } from './dev-icon'

function CatalogList({ group, onItemAdded }: { group: (typeof catalogGroups)[number]; onItemAdded?: () => void }) {
  const entries = fieldCatalog.filter(entry => entry.group === group.id)
  const { dragAndDropHooks } = useDragAndDrop({
    getAllowedDropOperations: () => ['copy'],
    getItems: keys =>
      [...keys].map(key => ({
        [catalogDragType]: String(key),
        'text/plain': fieldCatalog.find(entry => entry.kind === key)?.label ?? String(key),
      })),
  })

  return (
    <GridList
      aria-label={group.label}
      className="flex flex-col gap-0.5 outline-none"
      dragAndDropHooks={dragAndDropHooks}
      items={entries.map(entry => ({ ...entry, id: entry.kind }))}
      onAction={key => {
        addCatalogItem(key as CatalogKind)
        onItemAdded?.()
      }}
    >
      {entry => (
        <GridListItem
          className={({ isDragging, isFocusVisible, isHovered }) =>
            `flex cursor-grab items-center gap-2.5 rounded-lg px-2 py-1.5 outline-none transition-colors ${
              isHovered || isFocusVisible ? 'bg-default' : ''
            } ${isFocusVisible ? 'shadow-[inset_0_0_0_2px_var(--focus)]' : ''} ${isDragging ? 'opacity-50' : ''}`
          }
          textValue={entry.label}
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-separator bg-content1 text-muted">
            <DevIcon name={`kind:${entry.kind}`} size={16} />
          </span>
          <span className="min-w-0">
            <span className="block text-[13px] font-medium text-foreground">{entry.label}</span>
            <span className="block truncate text-[11.5px] text-muted">{entry.description}</span>
          </span>
        </GridListItem>
      )}
    </GridList>
  )
}

type CatalogPanelProps = {
  className?: string
  onItemAdded?: () => void
  project: FormBuilderProject | null
}

export function CatalogPanel({ className = '', onItemAdded, project }: CatalogPanelProps) {
  return (
    <aside className={`flex min-h-0 flex-1 flex-col border-r border-separator bg-background ${className}`}>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-3">
        {project && project.endpoints.length > 0 ? <ContractFieldsPicker onAdded={onItemAdded} project={project} /> : null}
        {catalogGroups.map(group => (
          <section key={group.id}>
            <h2 className="px-2 pb-1.5 pt-1 text-[11.5px] font-medium text-muted">{group.label}</h2>
            <CatalogList group={group} onItemAdded={onItemAdded} />
          </section>
        ))}
      </div>
    </aside>
  )
}
