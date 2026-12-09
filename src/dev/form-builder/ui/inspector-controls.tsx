import {
  Autocomplete,
  Checkbox,
  ComboBox,
  Description,
  FieldError,
  Input,
  Label,
  ListBox,
  NumberField,
  SearchField,
  Select,
  Switch,
  TextArea,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
} from '@heroui/react'
import type { ReactNode } from 'react'
import { useFilter } from 'react-aria-components'

// Controles del inspector: primitivas de HeroUI controladas por el estado del editor, no por AppForm,
// porque cada cambio se aplica al spec en vivo.

type BaseProps = {
  description?: ReactNode
  error?: string
  label: string
}

export function TextSetting({
  description,
  error,
  isDisabled,
  isMonospace = false,
  label,
  onChange,
  placeholder,
  type,
  value,
}: BaseProps & {
  isDisabled?: boolean
  isMonospace?: boolean
  onChange: (value: string) => void
  placeholder?: string
  type?: string
  value: string
}) {
  return (
    <TextField fullWidth isDisabled={isDisabled} isInvalid={Boolean(error)} onChange={onChange} type={type} value={value}>
      <Label>{label}</Label>
      <Input className={isMonospace ? 'font-mono text-[13px]' : undefined} placeholder={placeholder} />
      {description ? <Description>{description}</Description> : null}
      {error ? <FieldError>{error}</FieldError> : null}
    </TextField>
  )
}

/** Texto libre con sugerencias: elegir una escribe su `id`, o llama a `onSelect` si se indica. */
export function SuggestedTextSetting({
  description,
  error,
  isMonospace = false,
  label,
  onChange,
  onSelect = onChange,
  suggestions,
  value,
}: BaseProps & {
  isMonospace?: boolean
  onChange: (value: string) => void
  onSelect?: (id: string) => void
  suggestions: SettingOption[]
  value: string
}) {
  return (
    <ComboBox
      allowsCustomValue
      fullWidth
      inputValue={value}
      isInvalid={Boolean(error)}
      onInputChange={onChange}
      onSelectionChange={key => key !== null && onSelect(String(key))}
      selectedKey={suggestions.some(option => option.id === value) ? value : null}
    >
      <Label>{label}</Label>
      <ComboBox.InputGroup>
        <Input className={isMonospace ? 'font-mono text-[13px]' : undefined} />
        <ComboBox.Trigger />
      </ComboBox.InputGroup>
      <ComboBox.Popover>
        <ListBox>{optionItems(suggestions)}</ListBox>
      </ComboBox.Popover>
      {description ? <Description>{description}</Description> : null}
      {error ? <FieldError>{error}</FieldError> : null}
    </ComboBox>
  )
}

export function TextAreaSetting({
  description,
  error,
  label,
  onChange,
  value,
}: BaseProps & { onChange: (value: string) => void; value: string }) {
  return (
    <TextField fullWidth isInvalid={Boolean(error)} onChange={onChange} value={value}>
      <Label>{label}</Label>
      <TextArea rows={2} />
      {description ? <Description>{description}</Description> : null}
      {error ? <FieldError>{error}</FieldError> : null}
    </TextField>
  )
}

export function NumberSetting({
  description,
  error,
  label,
  maxValue,
  minValue,
  onChange,
  step,
  value,
}: BaseProps & {
  maxValue?: number
  minValue?: number
  onChange: (value: number | undefined) => void
  step?: number
  value: number | null | undefined
}) {
  return (
    <NumberField
      fullWidth
      isInvalid={Boolean(error)}
      maxValue={maxValue}
      minValue={minValue}
      onChange={next => onChange(Number.isNaN(next) ? undefined : next)}
      step={step}
      value={value ?? Number.NaN}
    >
      <Label>{label}</Label>
      <NumberField.Group>
        <NumberField.Input />
      </NumberField.Group>
      {description ? <Description>{description}</Description> : null}
      {error ? <FieldError>{error}</FieldError> : null}
    </NumberField>
  )
}

export function SwitchSetting({
  description,
  isSelected,
  label,
  onChange,
}: Omit<BaseProps, 'error'> & { isSelected: boolean; onChange: (value: boolean) => void }) {
  return (
    <Switch isSelected={isSelected} onChange={onChange}>
      <Switch.Content>
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
        <Label>{label}</Label>
      </Switch.Content>
      {description ? <Description>{description}</Description> : null}
    </Switch>
  )
}

export function CheckboxSetting({
  description,
  isDisabled,
  isSelected,
  label,
  onChange,
}: {
  description?: ReactNode
  isDisabled?: boolean
  isSelected: boolean
  label: string
  onChange: (value: boolean) => void
}) {
  return (
    <Checkbox isDisabled={isDisabled} isSelected={isSelected} onChange={onChange}>
      <Checkbox.Content>
        <Checkbox.Control>
          <Checkbox.Indicator />
        </Checkbox.Control>
        <Label>{label}</Label>
      </Checkbox.Content>
      {description ? <Description>{description}</Description> : null}
    </Checkbox>
  )
}

export type SettingOption = { description?: string; disabled?: boolean; icon?: ReactNode; id: string; label: string }

type SelectSettingProps = BaseProps & {
  isDisabled?: boolean
  isSearchable?: boolean
  onChange: (value: string | null) => void
  options: SettingOption[]
  placeholder?: string
  value: string | null | undefined
}

function optionItems(options: SettingOption[]) {
  return options.map(option => {
    const content = option.icon ? (
      <span className="flex min-w-0 items-center gap-2">
        {option.icon}
        <span className="truncate">{option.label}</span>
      </span>
    ) : (
      option.label
    )

    return (
      <ListBox.Item id={option.id} isDisabled={option.disabled} key={option.id} textValue={option.label}>
        {option.description ? (
          <span className="flex min-w-0 flex-col">
            {content}
            <span className="text-muted text-xs">{option.description}</span>
          </span>
        ) : (
          content
        )}
        <ListBox.ItemIndicator />
      </ListBox.Item>
    )
  })
}

function SearchableSelectSetting({ description, error, isDisabled, label, onChange, options, placeholder, value }: SelectSettingProps) {
  const { contains } = useFilter({ sensitivity: 'base' })

  return (
    <Autocomplete
      fullWidth
      isDisabled={isDisabled}
      isInvalid={Boolean(error)}
      onChange={key => onChange(key === null ? null : String(key))}
      placeholder={placeholder}
      value={value ?? null}
    >
      <Label>{label}</Label>
      <Autocomplete.Trigger>
        <Autocomplete.Value />
        <Autocomplete.Indicator />
      </Autocomplete.Trigger>
      <Autocomplete.Popover>
        <Autocomplete.Filter filter={contains}>
          <SearchField aria-label={`Buscar: ${label}`} autoFocus>
            <SearchField.Group>
              <SearchField.SearchIcon />
              <SearchField.Input placeholder="Buscar…" />
              <SearchField.ClearButton />
            </SearchField.Group>
          </SearchField>
          <ListBox renderEmptyState={() => <p className="px-3 py-2 text-sm text-muted">Sin resultados</p>}>{optionItems(options)}</ListBox>
        </Autocomplete.Filter>
      </Autocomplete.Popover>
      {description ? <Description>{description}</Description> : null}
      {error ? <FieldError>{error}</FieldError> : null}
    </Autocomplete>
  )
}

export function SelectSetting(props: SelectSettingProps) {
  const { description, error, isDisabled, isSearchable = false, label, onChange, options, placeholder = 'Selecciona', value } = props

  if (isSearchable) return <SearchableSelectSetting {...props} placeholder={placeholder} />

  return (
    <Select
      fullWidth
      isDisabled={isDisabled}
      isInvalid={Boolean(error)}
      onSelectionChange={key => onChange(key === null ? null : String(key))}
      placeholder={placeholder}
      selectedKey={value ?? null}
    >
      <Label>{label}</Label>
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>{optionItems(options)}</ListBox>
      </Select.Popover>
      {description ? <Description>{description}</Description> : null}
      {error ? <FieldError>{error}</FieldError> : null}
    </Select>
  )
}

export function SegmentedSetting<T extends string>({
  label,
  onChange,
  options,
  value,
}: {
  label: string
  onChange: (value: T) => void
  options: Array<{ id: T; label: string }>
  value: T
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <ToggleButtonGroup
        aria-label={label}
        className="w-full"
        disallowEmptySelection
        onSelectionChange={keys => {
          const [key] = [...keys]
          if (key !== undefined) onChange(String(key) as T)
        }}
        selectedKeys={[value]}
        selectionMode="single"
        size="sm"
      >
        {options.map((option, index) => (
          <ToggleButton className="flex-1" id={option.id} key={option.id}>
            {index > 0 ? <ToggleButtonGroup.Separator /> : null}
            {option.label}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </div>
  )
}

export function SettingsGroup({ children, title }: { children: ReactNode; title: string }) {
  return (
    <section className="flex flex-col gap-4 border-t border-separator px-3 py-4 first:border-t-0">
      <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted">{title}</h3>
      {children}
    </section>
  )
}
