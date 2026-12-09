import { Button, buttonVariants, Dropdown } from '@heroui/react'
import { requiresSession, useParameterGroups, useParameterOptions } from '@/shared/hooks/use-parameter-options'
import { createFieldSpec, getCatalogEntry, uniqueFieldName } from '../core/field-catalog'
import {
  type FieldConditionSpec,
  type FieldSpec,
  type FieldSpecOf,
  type FormItemSpec,
  fileTypeOptions,
  getFields,
  hasDynamicOptions,
  hasOptions,
  type OptionFieldSpec,
  parentFieldKinds,
  type SectionSpec,
  type SelectOptionSpec,
} from '../core/form-spec'
import { getPreviousTier, type LayoutTier, layoutTierMeta, layoutTiers, resolveSpan } from '../core/layout'
import { toKebabCase } from '../core/naming'
import { changeOptionFieldKind, getOptionKindChoices, type OptionFieldKind } from '../core/option-kinds'
import { type TextFormatId, textFormatIds, textFormats } from '../core/text-formats'
import { builderActions, formBuilderStore, useBuilderSelector } from '../state/form-builder.store'
import { applyContractName, assignUuidOptionValues, setFieldSpan, updateItem } from '../state/spec-operations'
import { ConditionEditor, defaultCondition, fieldOptions } from './condition-editor'
import { DevIcon } from './dev-icon'
import {
  CheckboxSetting,
  NumberSetting,
  SegmentedSetting,
  SelectSetting,
  type SettingOption,
  SettingsGroup,
  SuggestedTextSetting,
  SwitchSetting,
  TextAreaSetting,
  TextSetting,
} from './inspector-controls'
import { useContractNames } from './use-contract-fields'

type IssueLookup = (property: string) => string | undefined

const spanOptions = [
  { id: '3', label: '¼' },
  { id: '4', label: '⅓' },
  { id: '6', label: '½' },
  { id: '8', label: '⅔' },
  { id: '9', label: '¾' },
  { id: '12', label: 'Todo' },
]

const fileTypeLabels: Record<(typeof fileTypeOptions)[number], string> = {
  'application/pdf': 'PDF',
  'image/jpeg': 'JPEG',
  'image/png': 'PNG',
}

function patch<T extends FormItemSpec>(item: T, changes: Partial<T>, property: string) {
  builderActions.edit(spec => updateItem(spec, item.id, changes), { coalesceKey: `${item.id}:${property}` })
}

function keepDefaultValue(field: OptionFieldSpec, values: string[]) {
  if (Array.isArray(field.defaultValue)) return field.defaultValue.filter(value => values.includes(value))
  return field.defaultValue !== null && values.includes(field.defaultValue) ? field.defaultValue : null
}

/** Opciones fijas del padre de un campo dependiente con opciones fijas: cada opción elige a cuál pertenece. */
function useParentOptions(field: OptionFieldSpec) {
  const spec = useBuilderSelector(context => context.spec)
  if (!field.dependsOn || hasDynamicOptions(field)) return null
  const parent = getFields(spec).find(other => other.name === field.dependsOn)
  return parent && hasOptions(parent) && !hasDynamicOptions(parent) ? parent : null
}

function GroupedOptionMenu({
  canRemove,
  label,
  onMove,
  onRemove,
  targets,
}: {
  canRemove: boolean
  label: string
  onMove: (group: string) => void
  onRemove: () => void
  targets: SettingOption[]
}) {
  return (
    <Dropdown>
      <Dropdown.Trigger
        aria-label={`Acciones de ${label}`}
        className={`${buttonVariants({ isIconOnly: true, size: 'sm', variant: 'ghost' })} inline-flex`}
      >
        <DevIcon name="more" size={16} />
      </Dropdown.Trigger>
      <Dropdown.Popover placement="bottom end">
        <Dropdown.Menu
          aria-label={`Acciones de ${label}`}
          disabledKeys={canRemove ? [] : ['remove']}
          onAction={key => (key === 'remove' ? onRemove() : onMove(String(key).slice('move:'.length)))}
        >
          {targets.map(target => (
            <Dropdown.Item id={`move:${target.id}`} key={target.id} textValue={`Mover a ${target.label}`}>
              Mover a {target.label}
            </Dropdown.Item>
          ))}
          <Dropdown.Item id="remove" textValue="Quitar" variant="danger">
            Quitar
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  )
}

function OptionsEditor({ field, issue }: { field: OptionFieldSpec; issue: IssueLookup }) {
  const parent = useParentOptions(field)
  const setOptions = (options: SelectOptionSpec[], property = 'options') => {
    const defaultValue = keepDefaultValue(
      field,
      options.map(option => option.value)
    )
    patch<FieldSpec>(field, { defaultValue, options } as Partial<FieldSpec>, property)
  }
  const newOption = (): SelectOptionSpec => {
    const number = field.options.length + 1
    return { label: `Opción ${number}`, value: field.screenOptions?.valueFormat === 'uuid' ? crypto.randomUUID() : `opcion-${number}` }
  }
  const insertIntoGroup = (options: SelectOptionSpec[], option: SelectOptionSpec, group: string) => {
    const lastIndex = options.findLastIndex(current => current.parent === group)
    const position = lastIndex === -1 ? options.length : lastIndex + 1
    return [...options.slice(0, position), { ...option, parent: group }, ...options.slice(position)]
  }

  const canRemove = field.options.length > 1
  const withoutOption = (index: number) => field.options.filter((_, currentIndex) => currentIndex !== index)
  const hidesValues = field.screenOptions?.valueFormat === 'uuid'

  const optionRow = (option: SelectOptionSpec, index: number, position: number, moveTargets?: SettingOption[]) => {
    const showsValue = !hidesValues || Boolean(issue(`options.${index}.value`))

    return (
      <li className="flex flex-col gap-1" key={`${field.id}-${index}`}>
        <div className={`grid ${showsValue ? 'grid-cols-[1fr_1fr_auto]' : 'grid-cols-[1fr_auto]'} items-start gap-1.5`}>
          <TextSetting
            error={issue(`options.${index}.label`)}
            label={`Etiqueta ${position}`}
            onChange={label => {
              const options = field.options.map((current, currentIndex) =>
                currentIndex === index
                  ? { ...current, label, value: current.value === toKebabCase(current.label) ? toKebabCase(label) : current.value }
                  : current
              )
              setOptions(options, `options.${index}.label`)
            }}
            value={option.label}
          />
          {showsValue ? (
            <TextSetting
              error={issue(`options.${index}.value`)}
              isMonospace
              label="Valor"
              onChange={value =>
                setOptions(
                  field.options.map((current, currentIndex) => (currentIndex === index ? { ...current, value } : current)),
                  `options.${index}.value`
                )
              }
              value={option.value}
            />
          ) : null}
          <div className="mt-7">
            {moveTargets ? (
              <GroupedOptionMenu
                canRemove={canRemove}
                label={option.label}
                onMove={group => setOptions(insertIntoGroup(withoutOption(index), option, group), `options.${index}.parent`)}
                onRemove={() => setOptions(withoutOption(index))}
                targets={moveTargets}
              />
            ) : (
              <Button
                aria-label={`Quitar ${option.label}`}
                isDisabled={!canRemove}
                isIconOnly
                onPress={() => setOptions(withoutOption(index))}
                size="sm"
                variant="ghost"
              >
                <DevIcon name="remove" size={16} />
              </Button>
            )}
          </div>
        </div>
        {parent && issue(`options.${index}.parent`) ? <p className="text-[12px] text-danger">{issue(`options.${index}.parent`)}</p> : null}
      </li>
    )
  }

  if (!parent) {
    return (
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-foreground">{field.screenOptions ? 'Opciones de ejemplo' : 'Opciones'}</span>
        <ul className="flex flex-col gap-2">{field.options.map((option, index) => optionRow(option, index, index + 1))}</ul>
        {issue('options') ? <p className="text-[12px] text-danger">{issue('options')}</p> : null}
        <Button className="self-start" onPress={() => setOptions([...field.options, newOption()])} size="sm" variant="secondary">
          <DevIcon name="add" size={15} />
          Agregar opción
        </Button>
      </div>
    )
  }

  const groups = parent.options.map(candidate => ({ id: candidate.value, label: candidate.label }))
  const groupIds = new Set(groups.map(group => group.id))
  const entries = field.options.map((option, index) => ({ index, option }))
  const unassigned = entries.filter(({ option }) => !option.parent || !groupIds.has(option.parent))

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-foreground">Opciones por {parent.label}</span>
      {issue('options') ? <p className="text-[12px] text-danger">{issue('options')}</p> : null}
      {unassigned.length > 0 ? (
        <section aria-label="Sin grupo" className="flex flex-col gap-2 rounded-xl border border-danger/40 bg-danger/5 p-2">
          <span className="text-[12px] font-medium text-danger">Sin grupo</span>
          <ul className="flex flex-col gap-2">
            {unassigned.map(({ index, option }, position) => optionRow(option, index, position + 1, groups))}
          </ul>
        </section>
      ) : null}
      {groups.map(group => {
        const members = entries.filter(({ option }) => option.parent === group.id)

        return (
          <section aria-label={group.label} className="flex flex-col gap-2 rounded-xl border border-separator p-2" key={group.id}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate text-[12px] font-medium text-foreground">{group.label}</span>
              <span className="shrink-0 text-[11px] text-muted">{members.length === 1 ? '1 opción' : `${members.length} opciones`}</span>
            </div>
            {members.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {members.map(({ index, option }, position) =>
                  optionRow(
                    option,
                    index,
                    position + 1,
                    groups.filter(target => target.id !== group.id)
                  )
                )}
              </ul>
            ) : null}
            <Button
              aria-label={`Agregar opción a ${group.label}`}
              className="self-start"
              onPress={() => setOptions(insertIntoGroup(field.options, newOption(), group.id))}
              size="sm"
              variant="ghost"
            >
              <DevIcon name="add" size={15} />
              Agregar opción
            </Button>
          </section>
        )
      })}
    </div>
  )
}

function ParameterOptionsSettings({ field, issue }: { field: OptionFieldSpec; issue: IssueLookup }) {
  const group = field.parameterOptions?.group ?? ''
  const groups = useParameterGroups()
  const { data, error, isLoading, mutate } = useParameterOptions(group)
  const options = (data ?? []).map(option => ({ value: option.code, label: option.name }))
  const groupOptions: SettingOption[] = (groups.data ?? []).map(item => ({ id: item.group, label: item.group }))
  if (group && !groupOptions.some(option => option.id === group)) {
    groupOptions.push({ id: group, label: groups.data ? `${group} (no disponible)` : group, disabled: true })
  }

  return (
    <>
      <SelectSetting
        isSearchable
        description="Se muestran los nombres y se envían los códigos de las opciones activas, en su orden. Requiere iniciar sesión."
        error={issue('parameterOptions.group') ?? issue('parameterOptions')}
        isDisabled={groups.isLoading || Boolean(groups.error) || !groups.data?.length}
        label="Grupo de paramétricas"
        onChange={value => {
          if (!value || value === group) return
          patch<FieldSpec>(
            field,
            {
              parameterOptions: { ...field.parameterOptions, group: value },
              defaultValue: Array.isArray(field.defaultValue) ? [] : null,
            },
            'parameterOptions.group'
          )
        }}
        options={groupOptions}
        placeholder="Selecciona un grupo"
        value={group || null}
      />
      <NumberSetting
        description="Úsalo si el destino del formulario admite códigos más cortos que el catálogo."
        error={issue('parameterOptions.maxLength')}
        label="Longitud máxima del código"
        maxValue={50}
        minValue={1}
        onChange={maxLength => patch<FieldSpec>(field, { parameterOptions: { group, maxLength } }, 'parameterOptions.maxLength')}
        value={field.parameterOptions?.maxLength}
      />
      {groups.error ? (
        <div className="text-sm text-danger" role="alert">
          {requiresSession(groups.error)
            ? 'Inicia sesión para cargar los grupos de paramétricas.'
            : 'No se pudieron cargar los grupos de paramétricas.'}
          <Button onPress={() => void groups.mutate()} size="sm" variant="tertiary">
            Reintentar grupos
          </Button>
        </div>
      ) : groups.isLoading ? (
        <p className="text-sm text-muted" role="status">
          Cargando grupos…
        </p>
      ) : groups.data?.length === 0 ? (
        <p className="text-sm text-muted" role="status">
          No hay grupos de paramétricas.
        </p>
      ) : null}
      {error ? (
        <div className="text-sm text-danger" role="alert">
          {requiresSession(error) ? 'Inicia sesión para consultar las opciones.' : 'No se pudieron consultar las opciones.'}
          <Button onPress={() => void mutate()} size="sm" variant="tertiary">
            Reintentar
          </Button>
        </div>
      ) : isLoading ? (
        <p className="text-sm text-muted" role="status">
          Cargando opciones…
        </p>
      ) : data?.length === 0 ? (
        <p className="text-sm text-muted" role="status">
          El grupo no tiene opciones activas.
        </p>
      ) : null}
      {data && data.length > 0 ? (
        field.kind === 'multiselect' || field.kind === 'checkboxGroup' ? (
          <MultipleDefaultSettings field={{ ...field, options }} />
        ) : (
          <SelectSetting
            isSearchable
            error={issue('defaultValue')}
            label="Valor por defecto"
            onChange={value => patch<FieldSpec>(field, { defaultValue: value || null }, 'defaultValue')}
            options={[{ id: '', label: 'Ninguno' }, ...options.map(option => ({ id: option.value, label: option.label }))]}
            value={field.defaultValue ?? ''}
          />
        )
      ) : null}
    </>
  )
}

function ScreenOptionsSettings({ field, issue }: { field: OptionFieldSpec; issue: IssueLookup }) {
  const screenOptions = field.screenOptions
  const canSearch = field.kind === 'autocomplete' || field.kind === 'multiselect'
  const optionSource = { key: screenOptions?.key, search: screenOptions?.search }

  return (
    <div className="flex flex-col gap-3">
      <SegmentedSetting
        label="Origen de las opciones"
        onChange={source => {
          const initial = createFieldSpec(field.kind, field.id, [])
          const options =
            source === 'parameters' ? [] : field.options.length > 0 ? field.options : hasOptions(initial) ? initial.options : []
          patch<FieldSpec>(
            field,
            {
              screenOptions: source === 'screen' ? { maxLength: 100, valueFormat: 'text' } : undefined,
              parameterOptions: source === 'parameters' ? { group: '' } : undefined,
              options,
              defaultValue:
                source === 'parameters'
                  ? Array.isArray(field.defaultValue)
                    ? []
                    : null
                  : keepDefaultValue(
                      field,
                      options.map(option => option.value)
                    ),
              ...(source === 'parameters' ? { dependsOn: undefined } : {}),
            } as Partial<FieldSpec>,
            'optionsSource'
          )
        }}
        options={[
          { id: 'spec', label: 'Manuales' },
          { id: 'parameters', label: 'Paramétricas' },
          { id: 'screen', label: 'Por props' },
        ]}
        value={field.parameterOptions ? 'parameters' : screenOptions ? 'screen' : 'spec'}
      />
      {field.parameterOptions ? <ParameterOptionsSettings field={field} issue={issue} /> : null}
      {screenOptions ? (
        <>
          <TextSetting
            label="Clave del catálogo"
            description="Usar la misma clave para compartir las opciones entre campos."
            placeholder={field.name}
            value={screenOptions.key ?? ''}
            error={issue('screenOptions.key')}
            onChange={key => patch<FieldSpec>(field, { screenOptions: { ...screenOptions, key: key || undefined } }, 'screenOptions.key')}
          />
          {canSearch ? (
            <SwitchSetting
              description="Las opciones se buscan en el servidor mientras se escribe, en lugar de cargarlas todas."
              isSelected={screenOptions.search ?? false}
              label="Búsqueda en el servidor"
              onChange={isSearch =>
                patch<FieldSpec>(
                  field,
                  { screenOptions: { ...screenOptions, search: isSearch || undefined } } as Partial<FieldSpec>,
                  'screenOptions.search'
                )
              }
            />
          ) : null}
          {screenOptions.search ? (
            <p className="text-[12px] leading-4 text-muted">
              La pantalla pasa en <code className="font-mono">options.{screenOptions.key ?? field.name}</code> la función{' '}
              <code className="font-mono">load</code>, que recibe el texto buscado, y en <code className="font-mono">selected</code> las
              opciones ya elegidas al editar. La vista previa simula la búsqueda con las opciones de ejemplo.
            </p>
          ) : (
            <p className="text-[12px] leading-4 text-muted">
              La pantalla las pasa en la prop <code className="font-mono">options.{screenOptions.key ?? field.name}</code>, por ejemplo con
              datos del backend. Las opciones de ejemplo solo se usan en la vista previa.
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <SegmentedSetting
              label="Valores"
              onChange={valueFormat =>
                builderActions.edit(
                  spec => {
                    const next = updateItem(spec, field.id, {
                      screenOptions:
                        valueFormat === 'uuid' ? { ...optionSource, valueFormat } : { ...optionSource, maxLength: 100, valueFormat },
                    } as Partial<FieldSpec>)
                    return valueFormat === 'uuid' ? assignUuidOptionValues(next, field.id) : next
                  },
                  { coalesceKey: `${field.id}:screenOptions.valueFormat` }
                )
              }
              options={[
                { id: 'text', label: 'Texto' },
                { id: 'uuid', label: 'UUID' },
              ]}
              value={screenOptions.valueFormat}
            />
            {screenOptions.valueFormat === 'text' ? (
              <NumberSetting
                error={issue('screenOptions.maxLength')}
                label="Longitud máxima"
                minValue={1}
                onChange={maxLength =>
                  patch<FieldSpec>(
                    field,
                    { screenOptions: { ...optionSource, maxLength: maxLength ?? 100, valueFormat: 'text' } } as Partial<FieldSpec>,
                    'screenOptions.maxLength'
                  )
                }
                value={screenOptions.maxLength}
              />
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  )
}

function DependsOnSettings({ field, issue }: { field: OptionFieldSpec; issue: IssueLookup }) {
  const spec = useBuilderSelector(context => context.spec)
  const parents = getFields(spec).filter(other => other.id !== field.id && parentFieldKinds.has(other.kind))

  return (
    <SelectSetting
      isSearchable
      description="Solo se ofrecen las opciones del valor elegido en ese campo; mientras está vacío, este se deshabilita, y se vacía cuando cambia."
      error={issue('dependsOn')}
      label="Depende de"
      onChange={value => patch<FieldSpec>(field, { dependsOn: value || undefined } as Partial<FieldSpec>, 'dependsOn')}
      options={[{ id: '', label: 'Ningún campo' }, ...fieldOptions(parents)]}
      value={field.dependsOn ?? ''}
    />
  )
}

function ConditionSettings({ field, issue }: { field: FieldSpec; issue: IssueLookup }) {
  const spec = useBuilderSelector(context => context.spec)
  const fields = getFields(spec)
  const [source] = fields.filter(other => other.id !== field.id)
  const condition = field.condition
  const effects: Array<{ id: 'always' | FieldConditionSpec['effect']; label: string }> = [
    { id: 'always', label: 'Siempre' },
    { id: 'show', label: 'Mostrar si…' },
    ...(field.kind === 'file' ? [] : [{ id: 'enable' as const, label: 'Habilitar si…' }]),
  ]

  if (!source) {
    return <p className="text-[12px] leading-4 text-muted">Agrega otro campo para mostrar u habilitar este según su valor.</p>
  }

  return (
    <>
      <SegmentedSetting
        label="Disponible"
        onChange={effect =>
          patch<FieldSpec>(
            field,
            { condition: effect === 'always' ? undefined : { effect, when: condition?.when ?? defaultCondition(source) } },
            'condition.effect'
          )
        }
        options={effects}
        value={condition?.effect ?? 'always'}
      />
      {condition ? (
        <>
          <ConditionEditor
            fields={fields}
            issue={property => issue(`condition.when.${property}`)}
            onChange={(when, property) => patch<FieldSpec>(field, { condition: { ...condition, when } }, `condition.when.${property}`)}
            target={field.name}
            when={condition.when}
          />
          <p className="text-[12px] leading-4 text-muted">
            {condition.effect === 'show' ? 'Oculto' : 'Deshabilitado'}, el campo vuelve a su valor por defecto y no se valida
            {field.required ? '; es obligatorio solo cuando se cumple la condición' : ''}.
          </p>
        </>
      ) : null}
    </>
  )
}

function DateLimitSetting({
  field,
  issue,
  property,
}: {
  field: FieldSpecOf<'date'> | FieldSpecOf<'dateRange'>
  issue: IssueLookup
  property: 'maxDate' | 'minDate'
}) {
  const value = field[property]
  const isToday = value === 'today'

  return (
    <div className="flex flex-col gap-1.5">
      <TextSetting
        error={issue(property)}
        isDisabled={isToday}
        label={property === 'minDate' ? 'Fecha mínima' : 'Fecha máxima'}
        onChange={next => patch<FieldSpec>(field, { [property]: next || undefined }, property)}
        type="date"
        value={isToday ? '' : (value ?? '')}
      />
      <CheckboxSetting
        isSelected={isToday}
        label="Hoy"
        onChange={isSelected => patch<FieldSpec>(field, { [property]: isSelected ? 'today' : undefined }, property)}
      />
    </div>
  )
}

function MultipleDefaultSettings({ field }: { field: FieldSpecOf<'multiselect'> | FieldSpecOf<'checkboxGroup'> }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-foreground">Seleccionadas por defecto</span>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {field.options.map(option => (
          <CheckboxSetting
            isSelected={field.defaultValue.includes(option.value)}
            key={option.value}
            label={option.label}
            onChange={isSelected => {
              const defaultValue = isSelected
                ? field.options.map(current => current.value).filter(value => value === option.value || field.defaultValue.includes(value))
                : field.defaultValue.filter(value => value !== option.value)
              patch<FieldSpec>(field, { defaultValue }, 'defaultValue')
            }}
          />
        ))}
      </div>
    </div>
  )
}

function SelectionCountSettings({
  field,
  issue,
}: {
  field: FieldSpecOf<'multiselect'> | FieldSpecOf<'checkboxGroup'>
  issue: IssueLookup
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <NumberSetting
        error={issue('minSelected')}
        label="Mínimo de opciones"
        minValue={1}
        onChange={minSelected => patch<FieldSpec>(field, { minSelected: minSelected || undefined }, 'minSelected')}
        value={field.minSelected}
      />
      <NumberSetting
        error={issue('maxSelected')}
        label="Máximo de opciones"
        minValue={1}
        onChange={maxSelected => patch<FieldSpec>(field, { maxSelected: maxSelected || undefined }, 'maxSelected')}
        value={field.maxSelected}
      />
    </div>
  )
}

function LengthSettings({
  field,
  issue,
}: {
  field: FieldSpecOf<'text'> | FieldSpecOf<'password'> | FieldSpecOf<'textarea'> | FieldSpecOf<'richtext'>
  issue: IssueLookup
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <NumberSetting
        error={issue('minLength')}
        label="Longitud mínima"
        minValue={0}
        onChange={minLength => patch<FieldSpec>(field, { minLength } as Partial<FieldSpec>, 'minLength')}
        value={field.minLength}
      />
      <NumberSetting
        error={issue('maxLength')}
        label="Longitud máxima"
        minValue={1}
        onChange={maxLength => patch<FieldSpec>(field, { maxLength } as Partial<FieldSpec>, 'maxLength')}
        value={field.maxLength}
      />
    </div>
  )
}

function PatternSettings({ field, issue }: { field: FieldSpecOf<'text'> | FieldSpecOf<'password'>; issue: IssueLookup }) {
  const pattern = field.pattern ?? { message: '', source: '' }
  const setPattern = (next: { message: string; source: string }, property: string) =>
    patch<FieldSpec>(field, { pattern: next.source || next.message ? next : undefined } as Partial<FieldSpec>, property)

  return (
    <div className="flex flex-col gap-3">
      <TextSetting
        description="Expresión regular de JavaScript, sin barras. Ejemplo: ^[A-Z]{3}-\d{4}$"
        error={issue('pattern.source')}
        isMonospace
        label="Patrón"
        onChange={source => setPattern({ ...pattern, source }, 'pattern.source')}
        value={pattern.source}
      />
      {pattern.source ? (
        <TextSetting
          error={issue('pattern.message')}
          label="Mensaje si no coincide"
          onChange={message => setPattern({ ...pattern, message }, 'pattern.message')}
          value={pattern.message}
        />
      ) : null}
    </div>
  )
}

function KindSettings({ field, issue }: { field: FieldSpec; issue: IssueLookup }) {
  switch (field.kind) {
    case 'text': {
      const formatCheck = textFormats[field.inputType].check

      return (
        <>
          <SelectSetting
            description={
              formatCheck
                ? field.pattern && field.inputType !== 'email'
                  ? 'El patrón reemplaza la validación de este formato.'
                  : `Si no coincide: «${formatCheck.message}»`
                : undefined
            }
            isSearchable
            label="Formato"
            onChange={inputType => inputType && patch(field, { inputType: inputType as TextFormatId }, 'inputType')}
            options={textFormatIds.map(id => ({ id, label: textFormats[id].label }))}
            value={field.inputType}
          />
          <TextSetting
            label="Placeholder"
            onChange={placeholder => patch(field, { placeholder: placeholder || undefined }, 'placeholder')}
            value={field.placeholder ?? ''}
          />
          <TextSetting
            label="Valor por defecto"
            onChange={defaultValue => patch(field, { defaultValue }, 'defaultValue')}
            value={field.defaultValue}
          />
          <SwitchSetting
            isSelected={field.trim}
            label="Quitar espacios al inicio y al final"
            onChange={trim => patch(field, { trim }, 'trim')}
          />
          <SwitchSetting
            description="Al escribir y al validar."
            isSelected={field.uppercase ?? false}
            label="Convertir a mayúsculas"
            onChange={uppercase => patch(field, { uppercase: uppercase || undefined }, 'uppercase')}
          />
          <SwitchSetting
            description="Desactivarlo evita que el navegador sugiera los datos de quien llena el formulario, por ejemplo al registrar a otra persona."
            isSelected={field.autoComplete !== 'off'}
            label="Autocompletado del navegador"
            onChange={isEnabled => patch(field, { autoComplete: isEnabled ? undefined : 'off' }, 'autoComplete')}
          />
          <LengthSettings field={field} issue={issue} />
          <PatternSettings field={field} issue={issue} />
        </>
      )
    }
    case 'password':
      return (
        <>
          <SegmentedSetting
            label="Autocompletado"
            onChange={autoComplete => patch(field, { autoComplete }, 'autoComplete')}
            options={[
              { id: 'new-password', label: 'Nueva' },
              { id: 'current-password', label: 'Actual' },
            ]}
            value={field.autoComplete}
          />
          <TextSetting
            label="Placeholder"
            onChange={placeholder => patch(field, { placeholder: placeholder || undefined }, 'placeholder')}
            value={field.placeholder ?? ''}
          />
          <SwitchSetting
            description="Las mismas reglas que el backend: al menos 8 caracteres con mayúscula, minúscula, número y símbolo; como máximo 128."
            isSelected={field.backendPolicy ?? false}
            label="Política de contraseñas del backend"
            onChange={backendPolicy => patch(field, { backendPolicy: backendPolicy || undefined }, 'backendPolicy')}
          />
          {field.backendPolicy ? null : (
            <>
              <SwitchSetting
                description="Al menos 8 caracteres con mayúscula, minúscula, número y símbolo. A diferencia de la política del backend, la ñ y las tildes no cuentan como símbolo."
                isSelected={field.strongPassword ?? false}
                label="Contraseña segura"
                onChange={strongPassword => patch(field, { strongPassword: strongPassword || undefined }, 'strongPassword')}
              />
              <LengthSettings field={field} issue={issue} />
              <PatternSettings field={field} issue={issue} />
            </>
          )}
        </>
      )
    case 'textarea':
      return (
        <>
          <TextSetting
            label="Placeholder"
            onChange={placeholder => patch(field, { placeholder: placeholder || undefined }, 'placeholder')}
            value={field.placeholder ?? ''}
          />
          <TextAreaSetting
            label="Valor por defecto"
            onChange={defaultValue => patch(field, { defaultValue }, 'defaultValue')}
            value={field.defaultValue}
          />
          <NumberSetting
            label="Filas visibles"
            maxValue={20}
            minValue={2}
            onChange={rows => patch(field, { rows: rows ?? 4 }, 'rows')}
            value={field.rows}
          />
          <SwitchSetting
            isSelected={field.trim}
            label="Quitar espacios al inicio y al final"
            onChange={trim => patch(field, { trim }, 'trim')}
          />
          <LengthSettings field={field} issue={issue} />
        </>
      )
    case 'richtext':
      return (
        <>
          <TextSetting
            label="Placeholder"
            onChange={placeholder => patch(field, { placeholder: placeholder || undefined }, 'placeholder')}
            value={field.placeholder ?? ''}
          />
          <TextAreaSetting
            description="En Markdown, por ejemplo **negrita** o - elemento de lista."
            label="Valor por defecto"
            onChange={defaultValue => patch(field, { defaultValue }, 'defaultValue')}
            value={field.defaultValue}
          />
          <NumberSetting
            label="Líneas visibles"
            maxValue={20}
            minValue={3}
            onChange={rows => patch(field, { rows: rows ?? 5 }, 'rows')}
            value={field.rows}
          />
          <LengthSettings field={field} issue={issue} />
          <p className="text-[12px] leading-4 text-muted">La longitud cuenta el Markdown, incluidos símbolos como ** o #.</p>
        </>
      )
    case 'number':
      return (
        <>
          <SwitchSetting
            isSelected={field.integer}
            label="Solo números enteros"
            onChange={integer => patch(field, { integer }, 'integer')}
          />
          <div className="grid grid-cols-2 gap-3">
            <NumberSetting error={issue('min')} label="Mínimo" onChange={min => patch(field, { min }, 'min')} value={field.min} />
            <NumberSetting error={issue('max')} label="Máximo" onChange={max => patch(field, { max }, 'max')} value={field.max} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumberSetting
              label="Incremento"
              minValue={0}
              onChange={step => patch(field, { step: step || undefined }, 'step')}
              value={field.step}
            />
            <NumberSetting
              label="Valor por defecto"
              onChange={defaultValue => patch(field, { defaultValue: defaultValue ?? null }, 'defaultValue')}
              value={field.defaultValue}
            />
          </div>
        </>
      )
    case 'slider':
      return (
        <>
          <div className="grid grid-cols-2 gap-3">
            <NumberSetting error={issue('min')} label="Mínimo" onChange={min => patch(field, { min: min ?? 0 }, 'min')} value={field.min} />
            <NumberSetting label="Máximo" onChange={max => patch(field, { max: max ?? 100 }, 'max')} value={field.max} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumberSetting
              label="Incremento"
              minValue={0}
              onChange={step => patch(field, { step: step || 1 }, 'step')}
              value={field.step}
            />
            <NumberSetting
              error={issue('defaultValue')}
              label="Valor por defecto"
              onChange={defaultValue => patch(field, { defaultValue: defaultValue ?? field.min }, 'defaultValue')}
              value={field.defaultValue}
            />
          </div>
        </>
      )
    case 'otp':
      return (
        <>
          <NumberSetting
            description="Entre 4 y 8 caracteres."
            label="Longitud"
            maxValue={8}
            minValue={4}
            onChange={length => patch(field, { length: length ?? 6 }, 'length')}
            value={field.length}
          />
          <SegmentedSetting
            label="Caracteres"
            onChange={charset => patch(field, { charset }, 'charset')}
            options={[
              { id: 'digits', label: 'Números' },
              { id: 'alphanumeric', label: 'Letras y números' },
            ]}
            value={field.charset}
          />
        </>
      )
    case 'checkbox':
    case 'switch':
      return (
        <SwitchSetting
          isSelected={field.defaultValue}
          label="Marcado por defecto"
          onChange={defaultValue => patch<FieldSpec>(field, { defaultValue }, 'defaultValue')}
        />
      )
    case 'select':
    case 'autocomplete':
      return (
        <>
          <ScreenOptionsSettings field={field} issue={issue} />
          {!field.parameterOptions ? (
            <>
              <DependsOnSettings field={field} issue={issue} />
              <OptionsEditor field={field} issue={issue} />
              <SelectSetting
                isSearchable
                error={issue('defaultValue')}
                label="Valor por defecto"
                onChange={defaultValue => patch(field, { defaultValue: defaultValue === '' ? null : defaultValue }, 'defaultValue')}
                options={[{ id: '', label: 'Ninguno' }, ...field.options.map(option => ({ id: option.value, label: option.label }))]}
                value={field.defaultValue ?? ''}
              />
            </>
          ) : null}
          <TextSetting
            label="Placeholder"
            onChange={placeholder => patch(field, { placeholder: placeholder || undefined }, 'placeholder')}
            value={field.placeholder ?? ''}
          />
        </>
      )
    case 'multiselect':
    case 'checkboxGroup':
      return (
        <>
          <ScreenOptionsSettings field={field} issue={issue} />
          {!field.parameterOptions ? (
            <>
              <DependsOnSettings field={field} issue={issue} />
              <OptionsEditor field={field} issue={issue} />
              <MultipleDefaultSettings field={field} />
            </>
          ) : null}
          <SelectionCountSettings field={field} issue={issue} />
          {field.kind === 'multiselect' ? (
            <>
              <TextSetting
                label="Placeholder"
                onChange={placeholder => patch(field, { placeholder: placeholder || undefined }, 'placeholder')}
                value={field.placeholder ?? ''}
              />
              <SwitchSetting
                description="Debajo del campo, cada una con un botón para quitarla; el campo indica cuántas hay."
                isSelected={field.showChips ?? false}
                label="Mostrar las elegidas como chips"
                onChange={showChips => patch(field, { showChips: showChips || undefined }, 'showChips')}
              />
            </>
          ) : null}
        </>
      )
    case 'radio':
      return (
        <>
          <ScreenOptionsSettings field={field} issue={issue} />
          {!field.parameterOptions ? (
            <>
              <DependsOnSettings field={field} issue={issue} />
              <OptionsEditor field={field} issue={issue} />
              <SelectSetting
                isSearchable
                error={issue('defaultValue')}
                label="Valor por defecto"
                onChange={defaultValue => patch(field, { defaultValue: defaultValue || null }, 'defaultValue')}
                options={[{ id: '', label: 'Ninguno' }, ...field.options.map(option => ({ id: option.value, label: option.label }))]}
                value={field.defaultValue ?? ''}
              />
            </>
          ) : null}
        </>
      )
    case 'time':
      return (
        <div className="grid grid-cols-2 gap-3">
          <TextSetting
            error={issue('minTime')}
            label="Hora mínima"
            onChange={minTime => patch(field, { minTime: minTime || undefined }, 'minTime')}
            type="time"
            value={field.minTime ?? ''}
          />
          <TextSetting
            error={issue('maxTime')}
            label="Hora máxima"
            onChange={maxTime => patch(field, { maxTime: maxTime || undefined }, 'maxTime')}
            type="time"
            value={field.maxTime ?? ''}
          />
        </div>
      )
    case 'date':
    case 'dateRange':
      return (
        <div className="grid grid-cols-2 gap-3">
          <DateLimitSetting field={field} issue={issue} property="minDate" />
          <DateLimitSetting field={field} issue={issue} property="maxDate" />
        </div>
      )
    case 'file':
      return (
        <>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-foreground">Tipos permitidos</span>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {fileTypeOptions.map(type => (
                <CheckboxSetting
                  isSelected={field.accept.includes(type)}
                  key={type}
                  label={fileTypeLabels[type]}
                  onChange={isSelected => {
                    const accept = isSelected ? [...field.accept, type] : field.accept.filter(current => current !== type)
                    if (accept.length > 0) patch(field, { accept }, 'accept')
                  }}
                />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumberSetting
              label="Máximo de archivos"
              maxValue={10}
              minValue={1}
              onChange={maxFiles => patch(field, { maxFiles: maxFiles ?? 1 }, 'maxFiles')}
              value={field.maxFiles}
            />
            <NumberSetting
              label="Tamaño máximo (MB)"
              maxValue={20}
              minValue={1}
              onChange={maxSizeMb => patch(field, { maxSizeMb: maxSizeMb ?? 5 }, 'maxSizeMb')}
              value={field.maxSizeMb}
            />
          </div>
        </>
      )
  }
}

function OptionKindSetting({ field }: { field: OptionFieldSpec }) {
  const spec = useBuilderSelector(context => context.spec)

  return (
    <SelectSetting
      description="Conserva el origen de las opciones, la condición y el valor por defecto que admita el componente."
      label="Componente"
      onChange={kind => {
        if (!kind || kind === field.kind) return
        builderActions.edit(current => changeOptionFieldKind(current, field.id, kind as OptionFieldKind))
      }}
      options={getOptionKindChoices(spec, field).map(choice => ({
        description: choice.notes.join(' ') || undefined,
        icon: <DevIcon name={`kind:${choice.kind}`} size={14} />,
        id: choice.kind,
        label: getCatalogEntry(choice.kind).label,
      }))}
      value={field.kind}
    />
  )
}

function SpanSettings({ field }: { field: FieldSpec }) {
  const tier = useBuilderSelector(context => context.tier)
  const previousTier = getPreviousTier(tier)
  const isInherited = tier !== 'base' && field.span[tier] === undefined
  const setSpan = (targetTier: LayoutTier, value: number | null) =>
    builderActions.edit(spec => setFieldSpan(spec, field.id, targetTier, value), { coalesceKey: `${field.id}:span:${targetTier}` })

  return (
    <div className="flex flex-col gap-2">
      <SegmentedSetting
        label={`Ancho en ${layoutTierMeta[tier].label.toLowerCase()} (${resolveSpan(field.span, tier)} de 12)`}
        onChange={span => setSpan(tier, Number(span))}
        options={spanOptions}
        value={String(resolveSpan(field.span, tier))}
      />
      {previousTier ? (
        <p className="flex items-center justify-between gap-2 text-[12px] text-muted">
          {isInherited ? `Hereda el ancho de ${layoutTierMeta[previousTier].label.toLowerCase()}.` : 'Ancho propio de este tamaño.'}
          {isInherited ? null : (
            <button className="font-medium text-primary hover:underline" onClick={() => setSpan(tier, null)} type="button">
              Heredar
            </button>
          )}
        </p>
      ) : null}
      <fieldset className="m-0 grid grid-cols-3 gap-1.5 border-0 p-0">
        <legend className="sr-only">Ancho por tamaño</legend>
        {layoutTiers.map(current => (
          <button
            aria-pressed={current === tier}
            className={`flex flex-col items-center gap-0.5 rounded-lg border px-2 py-1.5 text-[11.5px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/60 ${
              current === tier ? 'border-primary/50 bg-primary/8 text-foreground' : 'border-separator text-muted hover:text-foreground'
            }`}
            key={current}
            onClick={() => builderActions.setTier(current)}
            type="button"
          >
            <DevIcon name={`tier:${current}`} size={15} />
            <span>{layoutTierMeta[current].label}</span>
            <span className="font-mono text-[11px]">
              {resolveSpan(field.span, current)}/12{current !== 'base' && field.span[current] === undefined ? ' ↑' : ''}
            </span>
          </button>
        ))}
      </fieldset>
    </div>
  )
}

function NameSetting({ field, issue }: { field: FieldSpec; issue: IssueLookup }) {
  const spec = useBuilderSelector(context => context.spec)
  const contractNames = useContractNames(spec)
  const taken = new Set(
    getFields(spec)
      .filter(other => other.id !== field.id)
      .map(other => other.name)
  )
  const available = contractNames.filter(contractName => !taken.has(contractName.name))
  const suggestions: SettingOption[] = available.map(contractName => ({
    description: contractName.required ? `${contractName.label} · obligatorio` : contractName.label,
    id: contractName.name,
    label: contractName.name,
  }))
  const common = {
    error: issue('name'),
    isMonospace: true,
    label: 'Nombre',
    onChange: (name: string) => patch<FieldSpec>(field, { name }, 'name'),
    value: field.name,
  }

  return suggestions.length > 0 ? (
    <SuggestedTextSetting
      {...common}
      description="Clave del valor en el schema y en la server action. La lista ofrece los campos del contrato que el formulario aún no usa; al elegir uno, el campo toma sus datos."
      onSelect={name => {
        const contractName = available.find(candidate => candidate.name === name)
        if (contractName) {
          builderActions.edit(current => applyContractName(current, field.id, contractName), { coalesceKey: `${field.id}:name` })
        }
      }}
      suggestions={suggestions}
    />
  ) : (
    <TextSetting {...common} description="Clave del valor en el schema y en la server action." />
  )
}

function SectionSettings({ section, issue }: { issue: IssueLookup; section: SectionSpec }) {
  return (
    <SettingsGroup title="Sección">
      <TextSetting error={issue('title')} label="Título" onChange={title => patch(section, { title }, 'title')} value={section.title} />
      <TextAreaSetting
        label="Descripción"
        onChange={description => patch(section, { description: description || undefined }, 'description')}
        value={section.description ?? ''}
      />
    </SettingsGroup>
  )
}

export function FieldSettings({ item, issue }: { issue: IssueLookup; item: FormItemSpec }) {
  if (item.kind === 'section') {
    return <SectionSettings issue={issue} section={item} />
  }

  const field = item
  const requiredLabel = field.kind === 'checkbox' ? 'Debe marcarse para enviar' : 'Obligatorio'
  const canBeRequired = field.kind !== 'switch' && field.kind !== 'slider'

  return (
    <>
      <SettingsGroup title="General">
        <TextSetting
          error={issue('label')}
          label="Etiqueta"
          onChange={label => {
            const spec = formBuilderStore.getSnapshot().context.spec
            const otherNames = getFields(spec)
              .filter(other => other.id !== field.id)
              .map(other => other.name)
            const isNameDerived = field.name === uniqueFieldName(field.label, otherNames)
            patch<FieldSpec>(field, isNameDerived ? { label, name: uniqueFieldName(label, otherNames) } : { label }, 'label')
          }}
          value={field.label}
        />
        <NameSetting field={field} issue={issue} />
        <TextAreaSetting
          label="Texto de ayuda"
          onChange={description => patch<FieldSpec>(field, { description: description || undefined }, 'description')}
          value={field.description ?? ''}
        />
        <SpanSettings field={field} />
        <SwitchSetting
          description={`La pantalla puede ocultarlo, deshabilitarlo o cambiar su ayuda con la prop fields.${field.name}; por ejemplo, al editar un registro. Oculto, no se valida ni se envía.${
            field.screenControl && field.required
              ? ' Como es obligatorio, al ocultarlo el formulario deja de exigirlo: lo debe exigir la action o el backend.'
              : ''
          }`}
          isSelected={field.screenControl ?? false}
          label="Controlado por la pantalla"
          onChange={screenControl => patch<FieldSpec>(field, { screenControl: screenControl || undefined }, 'screenControl')}
        />
      </SettingsGroup>

      {canBeRequired ? (
        <SettingsGroup title="Validación">
          <SwitchSetting
            isSelected={field.required}
            label={requiredLabel}
            onChange={required => patch<FieldSpec>(field, { required }, 'required')}
          />
          {field.required ? (
            <TextSetting
              description="Vacío usa el mensaje predeterminado."
              label="Mensaje de obligatorio"
              onChange={requiredMessage => patch<FieldSpec>(field, { requiredMessage: requiredMessage || undefined }, 'requiredMessage')}
              value={field.requiredMessage ?? ''}
            />
          ) : null}
        </SettingsGroup>
      ) : null}

      <SettingsGroup title="Condición">
        <ConditionSettings field={field} issue={issue} />
      </SettingsGroup>

      <SettingsGroup title="Propiedades">
        {hasOptions(field) ? <OptionKindSetting field={field} /> : null}
        <KindSettings field={field} issue={issue} />
      </SettingsGroup>
    </>
  )
}
