import { Autocomplete, Description, FieldError, Label, ListBox, SearchField, Tag, TagGroup } from '@heroui/react'
import { type ComponentProps, type ReactNode, useId, useState } from 'react'
import { type Key, useFilter } from 'react-aria-components'
import { type FieldPath, type FieldPathValue, type FieldValues, useController, useFormContext } from 'react-hook-form'
import useSWR from 'swr'
import { useDebouncedValue } from '@/shared/hooks/use-debounced-value'
import type { FormFieldHelpers } from './form.types'
import { assertUnsafeProps } from './form-guards'
import { useParentValue } from './use-parent-value'

type SelectionMode = 'single' | 'multiple'
type AutocompleteProps = ComponentProps<typeof Autocomplete<FormAutocompleteOption, SelectionMode>>
type AutocompletePopoverProps = ComponentProps<typeof Autocomplete.Popover>

type FormAutocompleteOption = {
  description?: ReactNode
  disabled?: boolean
  id: string
  label: ReactNode
  /** Con `dependsOn`, el valor del campo padre al que pertenece la opción. */
  parent?: string
  textValue?: string
}

/** `string | null` con selección simple y `string[]` con selección múltiple. */
type FormAutocompleteValue = string | null | string[]

type FormAutocompleteQuery = {
  /** Valor del campo padre con `dependsOn`; `null` sin padre. */
  parent: string | null
  text: string
}

/** @public */
export type FormAutocompleteSearch = {
  /** Opciones que coinciden con el texto, buscadas en el servidor. */
  load: (query: FormAutocompleteQuery) => Promise<FormAutocompleteOption[]>
  /** Opciones ya elegidas, como las del registro que se edita: sin ellas el campo no puede mostrar su etiqueta. */
  selected?: FormAutocompleteOption[]
}

type FormAutocompleteProps<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>> = {
  name: TName
  label: ReactNode
  options?: FormAutocompleteOption[]
  /** Busca las opciones en el servidor mientras se escribe, en lugar de filtrar `options`. */
  search?: FormAutocompleteSearch
  /**
   * Campo padre: se ofrecen solo las opciones cuyo `parent` coincide con su valor (con `search`, `load` lo recibe),
   * el campo se deshabilita mientras el padre está vacío y se vacía cuando el padre cambia.
   */
  dependsOn?: FieldPath<TValues>
  selectionMode?: SelectionMode
  showChips?: boolean
  description?: ReactNode
  hideErrorMessage?: boolean
  searchPlaceholder?: string
  emptyMessage?: ReactNode
  normalize?: (value: FormAutocompleteValue, helpers: FormFieldHelpers<TValues, TName>) => FormAutocompleteValue
  onValueChange?: (value: FormAutocompleteValue, helpers: FormFieldHelpers<TValues, TName>) => void
  autocompleteProps?: Omit<
    AutocompleteProps,
    'children' | 'defaultValue' | 'isInvalid' | 'items' | 'name' | 'onBlur' | 'onChange' | 'selectionMode' | 'value'
  >
  popoverProps?: Omit<AutocompletePopoverProps, 'children'>
}

const searchDebounceMs = 300

function toFormValue(value: Key | readonly Key[] | null, selectionMode: SelectionMode): FormAutocompleteValue {
  if (selectionMode === 'multiple') {
    return Array.isArray(value) ? value.map(String) : []
  }

  return value === null || Array.isArray(value) ? null : String(value)
}

function selectedIds(value: FormAutocompleteValue) {
  if (Array.isArray(value)) return value
  return value === null ? [] : [value]
}

function optionText(option: FormAutocompleteOption) {
  return option.textValue || (typeof option.label === 'string' ? option.label : option.id)
}

function uniqueOptions(options: FormAutocompleteOption[]) {
  return [...new Map(options.map(option => [option.id, option])).values()]
}

export function FormAutocomplete<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>>({
  autocompleteProps,
  dependsOn,
  description,
  emptyMessage = 'Sin resultados',
  hideErrorMessage = false,
  label,
  name,
  normalize,
  onValueChange,
  options = [],
  popoverProps,
  search,
  searchPlaceholder = 'Buscar…',
  selectionMode = 'single',
  showChips = false,
}: FormAutocompleteProps<TValues, TName>) {
  const form = useFormContext<TValues>()
  const { control, formState, getFieldState } = form
  const { field } = useController<TValues, TName>({
    control,
    name,
  })
  const { error } = getFieldState(name, formState)
  const helpers: FormFieldHelpers<TValues, TName> = {
    form,
    name,
  }
  const { contains } = useFilter({ sensitivity: 'base' })
  const value: FormAutocompleteValue =
    selectionMode === 'multiple' ? (Array.isArray(field.value) ? field.value : []) : (field.value ?? null)
  const [isOpen, setIsOpen] = useState(false)
  const [text, setText] = useState('')
  const [chosen, setChosen] = useState<FormAutocompleteOption[]>([])
  const searchText = useDebouncedValue(text, searchDebounceMs)
  const searchKey = useId()

  const parentKey = useParentValue<TValues>(dependsOn, nextParent => {
    const current = selectedIds(value)
    const kept = search ? [] : current.filter(id => options.some(option => option.id === id && option.parent === nextParent))
    if (kept.length === current.length) return
    const nextValue = selectionMode === 'multiple' ? kept : null
    form.setValue(name, nextValue as FieldPathValue<TValues, TName>, { shouldDirty: true })
  })
  const isWaitingParent = dependsOn !== undefined && parentKey === null

  const results = useSWR(
    search && isOpen && !isWaitingParent ? ['form-autocomplete-search', searchKey, parentKey, searchText] : null,
    () => search?.load({ parent: parentKey, text: searchText }) ?? [],
    { keepPreviousData: true, revalidateOnFocus: false }
  )
  const isSearching = results.isLoading || text !== searchText

  const ids = selectedIds(value)
  const items = search
    ? uniqueOptions([...[...(search.selected ?? []), ...chosen].filter(option => ids.includes(option.id)), ...(results.data ?? [])])
    : dependsOn
      ? options.filter(option => option.parent === parentKey)
      : options

  const isDisabled = autocompleteProps?.isDisabled || isWaitingParent
  const changeValue = (nextKeys: Key | readonly Key[] | null) => {
    const nextValue = normalize ? normalize(toFormValue(nextKeys, selectionMode), helpers) : toFormValue(nextKeys, selectionMode)
    if (search) {
      const nextIds = selectedIds(nextValue)
      setChosen(current => uniqueOptions([...current, ...items]).filter(option => nextIds.includes(option.id)))
    }
    field.onChange(nextValue as FieldPathValue<TValues, TName>)
    onValueChange?.(nextValue, helpers)
  }
  const knownOptions = uniqueOptions([...options, ...(search?.selected ?? []), ...chosen])
  const hasChips = showChips && selectionMode === 'multiple'
  const chips = hasChips ? ids.map(id => knownOptions.find(option => option.id === id) ?? { id, label: id }) : []

  assertUnsafeProps('FormAutocomplete.autocompleteProps', autocompleteProps, [
    'children',
    'defaultValue',
    'isInvalid',
    'items',
    'name',
    'onBlur',
    'onChange',
    'selectionMode',
    'value',
  ])
  assertUnsafeProps('FormAutocomplete.popoverProps', popoverProps, ['children'])

  const autocomplete = (
    <Autocomplete<FormAutocompleteOption, SelectionMode>
      fullWidth
      {...autocompleteProps}
      allowsEmptyCollection={search ? true : autocompleteProps?.allowsEmptyCollection}
      isDisabled={isDisabled}
      isInvalid={Boolean(error)}
      name={field.name}
      onBlur={field.onBlur}
      onOpenChange={nextIsOpen => {
        setIsOpen(nextIsOpen)
        if (!nextIsOpen) setText('')
        autocompleteProps?.onOpenChange?.(nextIsOpen)
      }}
      placeholder={autocompleteProps?.placeholder ?? (selectionMode === 'multiple' ? 'Selecciona opciones' : 'Selecciona una opción')}
      onChange={changeValue}
      selectionMode={selectionMode}
      value={value}
    >
      <Label>{label}</Label>
      <Autocomplete.Trigger>
        <Autocomplete.Value>
          {({ defaultChildren, isPlaceholder, selectedText }) => {
            if (isPlaceholder || selectionMode === 'single') return defaultChildren
            if (hasChips) return `${chips.length} ${chips.length === 1 ? 'opción elegida' : 'opciones elegidas'}`
            return selectedText
          }}
        </Autocomplete.Value>
        <Autocomplete.ClearButton aria-label="Limpiar selección" />
        <Autocomplete.Indicator />
      </Autocomplete.Trigger>
      {description ? <Description>{description}</Description> : null}
      {!hideErrorMessage && error ? <FieldError>{error.message}</FieldError> : null}
      <Autocomplete.Popover {...popoverProps}>
        <Autocomplete.Filter {...(search ? { inputValue: text, onInputChange: setText } : { filter: contains })}>
          <SearchField aria-label={searchPlaceholder} autoFocus>
            <SearchField.Group>
              <SearchField.SearchIcon />
              <SearchField.Input placeholder={searchPlaceholder} />
              <SearchField.ClearButton />
            </SearchField.Group>
          </SearchField>
          <ListBox
            renderEmptyState={() => <p className="px-3 py-2 text-sm text-muted">{search && isSearching ? 'Buscando…' : emptyMessage}</p>}
          >
            {items.map(option => (
              <ListBox.Item id={option.id} isDisabled={option.disabled} key={option.id} textValue={optionText(option)}>
                {option.description ? (
                  <div className="flex flex-col">
                    <span>{option.label}</span>
                    <span className="text-xs text-muted">{option.description}</span>
                  </div>
                ) : (
                  option.label
                )}
                <ListBox.ItemIndicator />
              </ListBox.Item>
            ))}
          </ListBox>
        </Autocomplete.Filter>
      </Autocomplete.Popover>
    </Autocomplete>
  )

  if (!hasChips) return autocomplete

  return (
    <div className="flex flex-col gap-2">
      {autocomplete}
      {chips.length > 0 ? (
        <TagGroup
          aria-label={typeof label === 'string' ? `${label}: opciones elegidas` : 'Opciones elegidas'}
          onRemove={isDisabled ? undefined : removed => changeValue(ids.filter(id => !removed.has(id)))}
          size="sm"
        >
          <TagGroup.List>
            {chips.map(option => (
              <Tag id={option.id} key={option.id} textValue={optionText(option)}>
                {option.label}
                <Tag.RemoveButton aria-label="Quitar" />
              </Tag>
            ))}
          </TagGroup.List>
        </TagGroup>
      ) : null}
    </div>
  )
}

export type { FormAutocompleteOption, FormAutocompleteProps, FormAutocompleteQuery, FormAutocompleteValue }
