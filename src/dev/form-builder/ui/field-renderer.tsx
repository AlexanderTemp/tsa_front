import { Typography } from '@heroui/react'
import { getLocalTimeZone, parseDate, parseTime, today } from '@internationalized/date'
import type { ReactNode } from 'react'
import { FormAutocomplete, type FormAutocompleteQuery } from '@/shared/ui/form/form-autocomplete'
import { FormCheckbox } from '@/shared/ui/form/form-checkbox'
import { FormCheckboxGroup } from '@/shared/ui/form/form-checkbox-group'
import { FormDatePicker } from '@/shared/ui/form/form-date-picker'
import { FormDateRangePicker } from '@/shared/ui/form/form-date-range-picker'
import { FormFileField } from '@/shared/ui/form/form-file-field'
import { FormInputOTP } from '@/shared/ui/form/form-input-otp'
import { FormNumberField } from '@/shared/ui/form/form-number-field'
import { FormParameterField } from '@/shared/ui/form/form-parameter-field'
import { FormPasswordField } from '@/shared/ui/form/form-password-field'
import { FormRadioGroup } from '@/shared/ui/form/form-radio-group'
import { FormRichTextEditor } from '@/shared/ui/form/form-rich-text-editor'
import { FormSelect } from '@/shared/ui/form/form-select'
import { FormSlider } from '@/shared/ui/form/form-slider'
import { FormSwitch } from '@/shared/ui/form/form-switch'
import { FormTextArea } from '@/shared/ui/form/form-text-area'
import { FormTextField } from '@/shared/ui/form/form-text-field'
import { FormTimeField } from '@/shared/ui/form/form-time-field'
import { FormWhen } from '@/shared/ui/form/form-when'
import { usesServerSearch } from '../core/emit-component'
import { type FieldSpec, type FormItemSpec, hasOptions, isFieldSpec, type OptionFieldSpec } from '../core/form-spec'
import { isConditionMet } from '../core/runtime-schema'
import { textFormats } from '../core/text-formats'
import { getDefaultValue, planCondition } from '../core/validation-plan'

type PreviewValues = Record<string, unknown>

const toDateLimit = (value: string | undefined) => (value === 'today' ? today(getLocalTimeZone()) : value ? parseDate(value) : undefined)

const previewSearchDelayMs = 250

function toPreviewOptions(field: OptionFieldSpec) {
  return field.options.map(option => ({ description: option.description, id: option.value, label: option.label, parent: option.parent }))
}

/** Simula la búsqueda en el servidor con las opciones del spec, que en el código generado pasa la pantalla. */
function previewSearch(field: OptionFieldSpec) {
  return async ({ parent, text }: FormAutocompleteQuery) => {
    await new Promise(resolve => window.setTimeout(resolve, previewSearchDelayMs))
    const query = text.trim().toLocaleLowerCase('es')
    return toPreviewOptions(field).filter(
      option => (parent === null || option.parent === parent) && option.label.toLocaleLowerCase('es').includes(query)
    )
  }
}

/** Versión en tiempo de ejecución de lo que emite `emit-component.ts`, para la vista previa. */
function PreviewField({ field, isEnabled }: { field: FieldSpec; isEnabled: boolean }) {
  const common = { description: field.description, label: field.label, name: field.name }
  const isDisabled = !isEnabled
  const dependsOn = hasOptions(field) ? field.dependsOn : undefined

  if (hasOptions(field) && field.parameterOptions) {
    return (
      <FormParameterField<PreviewValues>
        {...common}
        group={field.parameterOptions.group}
        isDisabled={isDisabled}
        isRequired={field.required}
        kind={field.kind}
        placeholder={'placeholder' in field ? field.placeholder : undefined}
        showChips={field.kind === 'multiselect' ? field.showChips : undefined}
      />
    )
  }

  switch (field.kind) {
    case 'text':
      return (
        <FormTextField<PreviewValues>
          {...common}
          inputProps={{
            autoComplete: field.autoComplete ?? textFormats[field.inputType].autoComplete,
            inputMode: textFormats[field.inputType].inputMode,
            placeholder: field.placeholder,
            type: textFormats[field.inputType].htmlType,
          }}
          normalize={field.uppercase ? value => value.toUpperCase() : undefined}
          normalizeOn="change"
          textFieldProps={{ fullWidth: true, isDisabled }}
        />
      )
    case 'password':
      return (
        <FormPasswordField<PreviewValues>
          {...common}
          autoComplete={field.autoComplete}
          placeholder={field.placeholder}
          textFieldProps={{ fullWidth: true, isDisabled }}
        />
      )
    case 'textarea':
      return (
        <FormTextArea<PreviewValues>
          {...common}
          textAreaProps={{ placeholder: field.placeholder, rows: field.rows }}
          textFieldProps={{ fullWidth: true, isDisabled }}
        />
      )
    case 'richtext':
      return <FormRichTextEditor<PreviewValues> {...common} isDisabled={isDisabled} minRows={field.rows} placeholder={field.placeholder} />
    case 'number':
      return (
        <FormNumberField<PreviewValues>
          {...common}
          numberFieldProps={{
            formatOptions: field.integer ? { maximumFractionDigits: 0 } : undefined,
            fullWidth: true,
            isDisabled,
            maxValue: field.max,
            minValue: field.min,
            step: field.step,
          }}
        />
      )
    case 'slider':
      return (
        <FormSlider<PreviewValues> {...common} sliderProps={{ isDisabled, maxValue: field.max, minValue: field.min, step: field.step }} />
      )
    case 'otp':
      return <FormInputOTP<PreviewValues> {...common} charset={field.charset} inputOTPProps={{ isDisabled }} length={field.length} />
    case 'checkbox':
      return <FormCheckbox<PreviewValues> {...common} checkboxProps={{ isDisabled }} />
    case 'switch':
      return <FormSwitch<PreviewValues> {...common} switchProps={{ isDisabled }} />
    case 'select':
      return (
        <FormSelect<PreviewValues>
          {...common}
          dependsOn={dependsOn}
          emptyOption={field.required ? undefined : (field.placeholder ?? 'Sin seleccionar')}
          options={toPreviewOptions(field)}
          selectProps={{ isDisabled, placeholder: field.required ? field.placeholder : undefined }}
        />
      )
    case 'autocomplete':
    case 'multiselect':
      return (
        <FormAutocomplete<PreviewValues>
          {...common}
          autocompleteProps={{ isDisabled, placeholder: field.placeholder }}
          dependsOn={dependsOn}
          {...(usesServerSearch(field) ? { search: { load: previewSearch(field) } } : { options: toPreviewOptions(field) })}
          selectionMode={field.kind === 'multiselect' ? 'multiple' : 'single'}
          showChips={field.kind === 'multiselect' ? field.showChips : undefined}
        />
      )
    case 'radio':
      return <FormRadioGroup<PreviewValues> {...common} dependsOn={dependsOn} groupProps={{ isDisabled }} options={field.options} />
    case 'checkboxGroup':
      return <FormCheckboxGroup<PreviewValues> {...common} dependsOn={dependsOn} groupProps={{ isDisabled }} options={field.options} />
    case 'date':
      return (
        <FormDatePicker<PreviewValues>
          {...common}
          datePickerProps={{ isDisabled, maxValue: toDateLimit(field.maxDate), minValue: toDateLimit(field.minDate) }}
        />
      )
    case 'dateRange':
      return (
        <FormDateRangePicker<PreviewValues>
          {...common}
          dateRangePickerProps={{ isDisabled, maxValue: toDateLimit(field.maxDate), minValue: toDateLimit(field.minDate) }}
        />
      )
    case 'time':
      return (
        <FormTimeField<PreviewValues>
          {...common}
          timeFieldProps={{
            isDisabled,
            maxValue: field.maxTime ? parseTime(field.maxTime) : undefined,
            minValue: field.minTime ? parseTime(field.minTime) : undefined,
          }}
        />
      )
    case 'file':
      return (
        <FormFileField<PreviewValues>
          {...common}
          accept={field.accept}
          maxFiles={field.maxFiles}
          maxSize={field.maxSizeMb * 1024 * 1024}
          multiple={field.maxFiles > 1}
        />
      )
  }
}

/** Equivalente de `FormWhen` en el código generado: muestra o habilita el campo según su condición. */
export function PreviewCondition({
  children,
  fields,
  item,
}: {
  children: (isEnabled: boolean) => ReactNode
  fields: FieldSpec[]
  item: FormItemSpec
}) {
  const when = isFieldSpec(item) && item.condition ? planCondition(item.condition.when, fields) : null

  if (!isFieldSpec(item) || !item.condition || !when) return children(true)

  const common = {
    name: item.name,
    resetValue: getDefaultValue(item),
    when: (values: PreviewValues) => isConditionMet(values, when),
  }

  return item.condition.effect === 'enable' ? (
    <FormWhen<PreviewValues> {...common} effect="enable">
      {children}
    </FormWhen>
  ) : (
    <FormWhen<PreviewValues> {...common}>{children(true)}</FormWhen>
  )
}

export function PreviewItem({ isEnabled = true, item }: { isEnabled?: boolean; item: FormItemSpec }) {
  if (!isFieldSpec(item)) {
    return (
      <div className="flex flex-col gap-1 border-b border-separator pb-2 pt-2">
        <Typography.Heading level={3}>{item.title}</Typography.Heading>
        {item.description ? (
          <Typography.Paragraph color="muted" size="sm">
            {item.description}
          </Typography.Paragraph>
        ) : null}
      </div>
    )
  }

  return <PreviewField field={item} isEnabled={isEnabled} />
}
