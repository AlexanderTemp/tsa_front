import { ListBox, Select } from '@heroui/react'

/** @public */
export type SelectFieldOption = { id: string; label: string }

type SelectFieldProps = {
  ariaLabel: string
  className?: string
  onChange: (value: string) => void
  options: SelectFieldOption[]
  value: string
}

export function SelectField({ ariaLabel, className = 'w-full sm:w-44', onChange, options, value }: SelectFieldProps) {
  return (
    <Select
      aria-label={ariaLabel}
      className={className}
      onSelectionChange={key => {
        if (key !== null) onChange(String(key))
      }}
      selectedKey={value}
      variant="secondary"
    >
      <Select.Trigger className="h-9 items-center py-0">
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {options.map(option => (
            <ListBox.Item id={option.id} key={option.id} textValue={option.label}>
              {option.label}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  )
}

export type { SelectFieldProps }
