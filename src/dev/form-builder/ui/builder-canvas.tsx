import { useEffect, useMemo } from 'react'
import type { Key } from 'react-aria-components'
import { Button, DropIndicator, GridList, GridListItem, isTextDropItem, useDragAndDrop } from 'react-aria-components'
import { useMediaQuery } from '@/shared/hooks/use-media-query'
import type { CatalogKind } from '../core/field-catalog'
import {
  type FieldSpec,
  type FieldSpecOf,
  type FormItemSpec,
  type FormSpec,
  getRuleFieldRoles,
  hasOptions,
  isFieldSpec,
} from '../core/form-spec'
import { resolveSpan } from '../core/layout'
import { textFormats } from '../core/text-formats'
import { builderActions, createItemId, formBuilderStore, useBuilderSelector } from '../state/form-builder.store'
import {
  createItem,
  duplicateItem,
  getDropIndex,
  insertFields,
  insertItem,
  moveItemBy,
  moveItems,
  removeItem,
  setFieldSpan,
} from '../state/spec-operations'
import { DevIcon } from './dev-icon'

export const catalogDragType = 'application/x-adas-form-kind'
const canvasDragType = 'application/x-adas-form-item'

const spanPresets = [
  { label: '¼', span: 3 },
  { label: '⅓', span: 4 },
  { label: '½', span: 6 },
  { label: '⅔', span: 8 },
  { label: '1', span: 12 },
] as const

function OptionMarks({ field }: { field: FieldSpecOf<'radio'> | FieldSpecOf<'checkboxGroup'> }) {
  const isSelected = (value: string) => (field.kind === 'radio' ? field.defaultValue === value : field.defaultValue.includes(value))
  const shape = field.kind === 'radio' ? 'rounded-full' : 'rounded-sm'

  return (
    <div className="flex flex-col gap-1.5">
      {field.options.map(option => (
        <span className="flex items-center gap-2 text-[13px] text-muted" key={option.value}>
          <span
            className={`size-3.5 ${shape} border ${isSelected(option.value) ? 'border-4 border-primary' : 'border-(--field-border)'}`}
          />
          {option.label}
        </span>
      ))}
    </div>
  )
}

function FieldMockControl({ field }: { field: FieldSpec }) {
  const box =
    'flex h-9 items-center rounded-(--field-radius) border border-(--field-border) bg-(--field-background) px-3 text-[13px] text-(--field-placeholder)'

  if (hasOptions(field) && field.parameterOptions) {
    return (
      <div className={`${box} justify-between gap-2`}>
        <span className="truncate">{field.parameterOptions.group ? `Opciones de ${field.parameterOptions.group}` : 'Paramétricas'}</span>
        <DevIcon className="shrink-0" name={`kind:${field.kind}`} size={14} />
      </div>
    )
  }

  switch (field.kind) {
    case 'textarea':
      return <div className={`${box} h-auto min-h-18 items-start py-2`}>{field.placeholder || ' '}</div>
    case 'richtext':
      return (
        <div className="overflow-hidden rounded-(--field-radius) border border-(--field-border) bg-(--field-background)">
          <div className="flex gap-3 border-b border-(--field-border) px-3 py-1.5 font-mono text-[11px] font-semibold text-muted">
            <span>B</span>
            <span className="italic">I</span>
            <span>H2</span>
            <span>• —</span>
            <span>1.</span>
          </div>
          <div className="min-h-16 px-3 py-2 text-[13px] text-(--field-placeholder)">{field.placeholder || ' '}</div>
        </div>
      )
    case 'checkbox':
    case 'switch':
      return null
    case 'select':
    case 'autocomplete':
      return (
        <div className={`${box} justify-between`}>
          <span>{field.placeholder || 'Selecciona una opción'}</span>
          <DevIcon name={`kind:${field.kind}`} size={14} />
        </div>
      )
    case 'multiselect':
      return (
        <div className={`${box} justify-between gap-2`}>
          <span className="truncate">
            {field.defaultValue.length > 0
              ? field.options
                  .filter(option => field.defaultValue.includes(option.value))
                  .map(option => option.label)
                  .join(', ')
              : field.placeholder || 'Selecciona opciones'}
          </span>
          <DevIcon className="shrink-0" name="kind:multiselect" size={14} />
        </div>
      )
    case 'radio':
    case 'checkboxGroup':
      return <OptionMarks field={field} />
    case 'date':
    case 'dateRange':
      return (
        <div className={`${box} justify-between`}>
          <span>{field.kind === 'date' ? 'dd/mm/aaaa' : 'dd/mm/aaaa – dd/mm/aaaa'}</span>
          <DevIcon name={`kind:${field.kind}`} size={14} />
        </div>
      )
    case 'time':
      return (
        <div className={`${box} justify-between`}>
          <span>--:--</span>
          <DevIcon name="kind:time" size={14} />
        </div>
      )
    case 'slider': {
      const percent = ((field.defaultValue - field.min) / (field.max - field.min || 1)) * 100

      return (
        <div className="flex items-center gap-3 py-1.5">
          <div className="relative h-1.5 flex-1 rounded-full bg-default">
            <div className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${percent}%` }} />
          </div>
          <span className="w-10 text-right font-mono text-[12px] text-muted">{field.defaultValue}</span>
        </div>
      )
    }
    case 'otp':
      return (
        <div className="flex gap-1.5">
          {Array.from({ length: field.length }, (_, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: cada casilla es una posición fija del código.
            <span className="size-9 rounded-(--field-radius) border border-(--field-border) bg-(--field-background)" key={index} />
          ))}
        </div>
      )
    case 'file':
      return (
        <div className="flex h-14 items-center justify-center gap-2 rounded-(--field-radius) border border-dashed border-(--field-border) text-[12.5px] text-muted">
          <DevIcon name="kind:file" size={15} />
          {field.maxFiles > 1 ? `Hasta ${field.maxFiles} archivos` : '1 archivo'} · {field.maxSizeMb} MB
        </div>
      )
    case 'password':
      return <div className={box}>{field.placeholder || '••••••••'}</div>
    case 'number':
      return <div className={box}>{field.defaultValue ?? '0'}</div>
    case 'text':
      return <div className={box}>{field.placeholder || field.defaultValue || ' '}</div>
  }
}

function describeField(field: FieldSpec) {
  const hints: string[] = []

  if ('minLength' in field && field.minLength) hints.push(`mín. ${field.minLength}`)
  if ('maxLength' in field && field.maxLength) hints.push(`máx. ${field.maxLength}`)
  const formatHint = field.kind === 'text' ? textFormats[field.inputType].hint : undefined
  if (formatHint) hints.push(formatHint)
  if (field.kind === 'password' && !field.backendPolicy && field.strongPassword) hints.push('segura')
  if ('pattern' in field && field.pattern) hints.push('patrón')
  if ((field.kind === 'number' || field.kind === 'slider') && (field.min !== undefined || field.max !== undefined))
    hints.push(`${field.min ?? '−∞'} a ${field.max ?? '∞'}`)
  if (field.kind === 'number' && field.integer) hints.push('entero')
  if ((field.kind === 'date' || field.kind === 'dateRange') && (field.minDate || field.maxDate)) hints.push('rango')
  if (field.kind === 'time' && (field.minTime || field.maxTime)) hints.push('rango')
  if ('minSelected' in field && field.minSelected) hints.push(`mín. ${field.minSelected}`)
  if ('maxSelected' in field && field.maxSelected) hints.push(`máx. ${field.maxSelected}`)
  if (field.kind === 'otp') hints.push(field.charset === 'digits' ? `${field.length} dígitos` : `${field.length} caracteres`)
  if (field.condition) hints.push(`${field.condition.effect === 'show' ? 'visible' : 'habilitado'} si ${field.condition.when.field}`)
  if ('dependsOn' in field && field.dependsOn) hints.push(`depende de ${field.dependsOn}`)
  if (hasOptions(field) && field.screenOptions?.search) hints.push('búsqueda en servidor')
  if (hasOptions(field) && field.parameterOptions) hints.push(`paramétricas: ${field.parameterOptions.group || 'sin grupo'}`)

  return hints
}

function ItemMock({ item }: { item: FormItemSpec }) {
  if (!isFieldSpec(item)) {
    return (
      <div className="border-b border-separator pb-2 pt-1">
        <p className="text-[15px] font-semibold text-foreground">{item.title}</p>
        {item.description ? <p className="mt-0.5 text-[13px] text-muted">{item.description}</p> : null}
      </div>
    )
  }

  const hints = describeField(item)
  const isInline = item.kind === 'checkbox' || item.kind === 'switch'

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        {isInline ? (
          <span
            className={`shrink-0 border border-(--field-border) ${item.kind === 'switch' ? 'h-4 w-7 rounded-full' : 'size-4 rounded-sm'} ${item.defaultValue ? 'border-primary bg-primary' : ''}`}
          />
        ) : null}
        <span className="truncate text-[13px] font-medium text-foreground">{item.label}</span>
        {item.required ? (
          <span className="text-[13px] text-danger" title="Obligatorio">
            *
          </span>
        ) : null}
        <span className="field-name ml-auto flex shrink-0 items-center gap-1 font-mono text-[11px] text-muted">{item.name}</span>
      </div>
      <FieldMockControl field={item} />
      {item.description ? <p className="text-[12px] leading-4 text-muted">{item.description}</p> : null}
      {hints.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {hints.map(hint => (
            <span className="rounded-full bg-default px-1.5 py-px text-[10.5px] font-medium text-muted" key={hint}>
              {hint}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  )
}

const itemActionClassName =
  'flex size-6 items-center justify-center rounded-md text-muted outline-none transition-colors hover:bg-default hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/60'

function ItemToolbar({ item, showEdit }: { item: FormItemSpec; showEdit: boolean }) {
  const tier = useBuilderSelector(context => context.tier)
  const span = isFieldSpec(item) ? resolveSpan(item.span, tier) : 12

  return (
    <div className="flex items-center gap-0.5 rounded-lg border border-separator bg-content1 p-0.5 shadow-sm">
      <Button aria-label="Arrastrar para mover" className={`${itemActionClassName} hidden cursor-grab sm:flex`} slot="drag">
        <DevIcon name="drag" size={14} />
      </Button>
      <Button aria-label="Subir" className={itemActionClassName} onPress={() => builderActions.edit(spec => moveItemBy(spec, item.id, -1))}>
        <DevIcon name="up" size={14} />
      </Button>
      <Button aria-label="Bajar" className={itemActionClassName} onPress={() => builderActions.edit(spec => moveItemBy(spec, item.id, 1))}>
        <DevIcon name="down" size={14} />
      </Button>
      {isFieldSpec(item) ? (
        <div className="hidden items-center border-x border-separator px-0.5 sm:flex">
          {spanPresets.map(preset => (
            <Button
              aria-label={`Ancho ${preset.span} de 12 columnas`}
              aria-pressed={span === preset.span}
              className={`${itemActionClassName} w-6 text-[11px] font-semibold ${span === preset.span ? 'bg-primary/12 text-primary' : ''}`}
              key={preset.span}
              onPress={() => builderActions.edit(spec => setFieldSpan(spec, item.id, tier, preset.span))}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      ) : null}
      <Button
        aria-label="Duplicar"
        className={itemActionClassName}
        onPress={() => {
          const newId = createItemId()
          builderActions.edit(spec => duplicateItem(spec, item.id, newId), { selectedId: newId })
        }}
      >
        <DevIcon name="copy" size={14} />
      </Button>
      <Button
        aria-label="Eliminar"
        className={`${itemActionClassName} hover:text-danger`}
        onPress={() => builderActions.edit(spec => removeItem(spec, item.id), { selectedId: null })}
      >
        <DevIcon name="remove" size={14} />
      </Button>
      {showEdit ? (
        <Button
          aria-label="Editar propiedades"
          className={`${itemActionClassName} text-primary`}
          onPress={() => {
            builderActions.select(item.id)
            builderActions.setOpenPanel('inspector')
          }}
        >
          <DevIcon name="settings" size={14} />
        </Button>
      ) : null}
    </div>
  )
}

export function addCatalogItem(kind: CatalogKind) {
  const id = createItemId()
  const { selectedId } = formBuilderStore.getSnapshot().context

  builderActions.edit(
    spec => {
      const selectedIndex = spec.items.findIndex(item => item.id === selectedId)
      return insertItem(spec, createItem(kind, id, spec), selectedIndex === -1 ? spec.items.length : selectedIndex + 1)
    },
    { selectedId: id }
  )
}

export function addContractFields(fields: FieldSpec[], beforeInsert: (spec: FormSpec) => FormSpec = spec => spec) {
  const ids = fields.map(() => createItemId())
  const { selectedId } = formBuilderStore.getSnapshot().context

  builderActions.edit(
    spec => {
      const selectedIndex = spec.items.findIndex(item => item.id === selectedId)
      return insertFields(beforeInsert(spec), fields, ids, selectedIndex === -1 ? spec.items.length : selectedIndex + 1)
    },
    { selectedId: ids[0] ?? null }
  )
}

export function BuilderCanvas({ issuePaths }: { issuePaths: ReadonlySet<string> }) {
  const items = useBuilderSelector(context => context.spec.items)
  const selectedId = useBuilderSelector(context => context.selectedId)
  const tier = useBuilderSelector(context => context.tier)
  const rules = useBuilderSelector(context => context.spec.rules)
  const selectedRuleId = useBuilderSelector(context => context.selectedRuleId)
  const isInspectorDocked = useMediaQuery('(min-width: 1024px)')
  const ruleRoles = useMemo(() => {
    const rule = rules.find(candidate => candidate.id === selectedRuleId)
    return new Map(rule ? getRuleFieldRoles(rule).map(({ name, role }) => [name, role]) : [])
  }, [rules, selectedRuleId])

  useEffect(() => {
    const [firstName] = ruleRoles.keys()
    const item = items.find(candidate => isFieldSpec(candidate) && candidate.name === firstName)
    if (item) document.querySelector(`[data-item-id="${item.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [items, ruleRoles])

  const { dragAndDropHooks } = useDragAndDrop<FormItemSpec>({
    acceptedDragTypes: [catalogDragType, canvasDragType],
    getItems: keys => [...keys].map(key => ({ [canvasDragType]: String(key), 'text/plain': String(key) })),
    getAllowedDropOperations: () => ['move'],
    onInsert: async event => {
      const kinds = await Promise.all(
        event.items.filter(isTextDropItem).map(dropItem => (dropItem.types.has(catalogDragType) ? dropItem.getText(catalogDragType) : null))
      )
      const ids: string[] = []

      builderActions.edit(spec => {
        let next = spec
        let index = getDropIndex(spec, String(event.target.key), event.target.dropPosition === 'after' ? 'after' : 'before')

        for (const kind of kinds) {
          if (!kind) continue
          const id = createItemId()
          ids.push(id)
          next = insertItem(next, createItem(kind as CatalogKind, id, next), index)
          index += 1
        }

        return next
      })

      if (ids[0]) builderActions.select(ids[0])
    },
    onReorder: event => {
      const keys = [...event.keys].map(String)
      builderActions.edit(spec =>
        moveItems(spec, keys, String(event.target.key), event.target.dropPosition === 'after' ? 'after' : 'before')
      )
    },
    onRootDrop: async event => {
      const kinds = await Promise.all(
        event.items.filter(isTextDropItem).map(dropItem => (dropItem.types.has(catalogDragType) ? dropItem.getText(catalogDragType) : null))
      )

      builderActions.edit(spec =>
        kinds.reduce((next, kind) => (kind ? insertItem(next, createItem(kind as CatalogKind, createItemId(), next)) : next), spec)
      )
    },
    renderDropIndicator: target => (
      <DropIndicator
        className={({ isDropTarget }) =>
          `relative w-0 self-stretch outline-none ${isDropTarget ? 'before:absolute before:inset-y-1 before:-left-0.5 before:w-0.75 before:rounded-full before:bg-primary' : ''}`
        }
        target={target}
      />
    ),
  })

  return (
    <GridList
      aria-label="Campos del formulario"
      className="-mx-2 flex min-h-60 flex-wrap content-start items-start outline-none"
      // GridList guarda en caché cada ítem renderizado y solo lo invalida si cambia el ítem: el ancho según el tamaño
      // elegido, los errores y la barra de cada campo dependen de valores externos.
      dependencies={[tier, issuePaths, isInspectorDocked, ruleRoles]}
      dragAndDropHooks={dragAndDropHooks}
      items={items}
      layout="grid"
      onSelectionChange={keys => {
        const [first] = keys === 'all' ? [] : [...keys]
        builderActions.select(first === undefined ? null : String(first as Key))
      }}
      renderEmptyState={({ isDropTarget }) => (
        <div
          className={`mx-2 flex min-h-60 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
            isDropTarget ? 'border-primary bg-primary/5' : 'border-separator'
          }`}
        >
          <DevIcon className="text-muted" name="empty" size={28} />
          <p className="text-sm font-medium text-foreground">Arrastra un componente del catálogo</p>
          <p className="max-w-xs text-[13px] text-muted">
            También puedes hacer clic en un componente o pulsar Enter sobre él para agregarlo.
          </p>
        </div>
      )}
      selectedKeys={selectedId ? [selectedId] : []}
      selectionBehavior="replace"
      selectionMode="single"
    >
      {item => {
        const span = isFieldSpec(item) ? resolveSpan(item.span, tier) : 12
        const hasIssue = issuePaths.has(item.id)
        const ruleRole = isFieldSpec(item) ? ruleRoles.get(item.name) : undefined

        return (
          <GridListItem
            className={({ isDragging, isFocusVisible, isSelected }) =>
              `group relative rounded-xl p-2 outline-none transition-[background-color,box-shadow] ${
                isSelected
                  ? 'bg-primary/6 shadow-[inset_0_0_0_1.5px_var(--accent)]'
                  : ruleRole
                    ? 'bg-secondary/8 shadow-[inset_0_0_0_1.5px_var(--secondary)]'
                    : 'hover:shadow-[inset_0_0_0_1px_var(--border)]'
              } ${isFocusVisible ? 'shadow-[inset_0_0_0_2px_var(--focus)]' : ''} ${isDragging ? 'opacity-40' : ''}`
            }
            id={item.id}
            style={{ width: `${(span / 12) * 100}%` }}
            textValue={isFieldSpec(item) ? item.label : item.title}
          >
            {({ isSelected }) => (
              <>
                <div className={isSelected ? '[&_.field-name]:invisible' : 'group-hover:[&_.field-name]:invisible'} data-item-id={item.id}>
                  <ItemMock item={item} />
                </div>
                {ruleRole ? (
                  <span className="absolute -top-2 left-2 z-10 rounded-full bg-secondary px-1.5 py-px text-[10.5px] font-semibold text-secondary-foreground">
                    {ruleRole}
                  </span>
                ) : null}
                {hasIssue ? (
                  <span
                    className="absolute left-1 top-1 flex size-4 items-center justify-center text-danger"
                    title="Este campo tiene errores"
                  >
                    <DevIcon name="danger" size={14} />
                  </span>
                ) : null}
                <div
                  className={`absolute -top-3 right-2 z-10 transition-opacity ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'}`}
                >
                  <ItemToolbar item={item} showEdit={!isInspectorDocked} />
                </div>
              </>
            )}
          </GridListItem>
        )
      }}
    </GridList>
  )
}
