import { emitConditionMet, generatedFileNotice } from './emit-schema'
import {
  type FieldKind,
  type FieldSpec,
  type FormItemSpec,
  type FormSpec,
  getFields,
  hasOptions,
  isFieldSpec,
  type SelectOptionSpec,
} from './form-spec'
import { type FieldSpan, resolveSpan } from './layout'
import { getFormNames } from './naming'
import { jsxTextAttribute, stringLiteral } from './source-literals'
import { textFormats } from './text-formats'
import { planCondition } from './validation-plan'

const fieldComponents: Record<FieldKind, { component: string; module: string }> = {
  autocomplete: { component: 'FormAutocomplete', module: 'form-autocomplete' },
  checkbox: { component: 'FormCheckbox', module: 'form-checkbox' },
  checkboxGroup: { component: 'FormCheckboxGroup', module: 'form-checkbox-group' },
  date: { component: 'FormDatePicker', module: 'form-date-picker' },
  dateRange: { component: 'FormDateRangePicker', module: 'form-date-range-picker' },
  file: { component: 'FormFileField', module: 'form-file-field' },
  multiselect: { component: 'FormAutocomplete', module: 'form-autocomplete' },
  number: { component: 'FormNumberField', module: 'form-number-field' },
  otp: { component: 'FormInputOTP', module: 'form-input-otp' },
  password: { component: 'FormPasswordField', module: 'form-password-field' },
  radio: { component: 'FormRadioGroup', module: 'form-radio-group' },
  richtext: { component: 'FormRichTextEditor', module: 'form-rich-text-editor' },
  select: { component: 'FormSelect', module: 'form-select' },
  slider: { component: 'FormSlider', module: 'form-slider' },
  switch: { component: 'FormSwitch', module: 'form-switch' },
  text: { component: 'FormTextField', module: 'form-text-field' },
  textarea: { component: 'FormTextArea', module: 'form-text-area' },
  time: { component: 'FormTimeField', module: 'form-time-field' },
}

const screenOptionTypes: Partial<Record<FieldKind, string>> = {
  autocomplete: 'FormAutocompleteOption',
  checkboxGroup: 'FormCheckboxGroupOption',
  multiselect: 'FormAutocompleteOption',
  radio: 'FormRadioOption',
  select: 'FormSelectOption',
}

const emptySelectLabel = 'Sin seleccionar'

function fieldComponent(field: FieldSpec) {
  return hasOptions(field) && field.parameterOptions
    ? { component: 'FormParameterField', module: 'form-parameter-field' }
    : fieldComponents[field.kind]
}

type ObjectEntry = [key: string, value: string | undefined]

function objectLiteral(entries: ObjectEntry[]) {
  const present = entries.filter((entry): entry is [string, string] => entry[1] !== undefined)
  return present.length === 0 ? undefined : `{ ${present.map(([key, value]) => `${key}: ${value}`).join(', ')} }`
}

function optionalString(value: string | undefined) {
  return value ? stringLiteral(value) : undefined
}

function emitOptions(options: SelectOptionSpec[], valueKey: 'id' | 'value', withParent: boolean) {
  return `[${options
    .map(option =>
      objectLiteral(
        [
          ['description', optionalString(option.description)] as ObjectEntry,
          [valueKey, stringLiteral(option.value)] as ObjectEntry,
          ['label', stringLiteral(option.label)] as ObjectEntry,
          ['parent', withParent ? optionalString(option.parent) : undefined] as ObjectEntry,
        ].sort(([left], [right]) => left.localeCompare(right))
      )
    )
    .join(', ')}]`
}

export function usesServerSearch(field: FieldSpec) {
  return hasOptions(field) && field.screenOptions?.search === true
}

function emitLimit(parser: 'parseDate' | 'parseTime', value: string | undefined) {
  if (!value) return undefined
  return value === 'today' ? 'today(getLocalTimeZone())' : `${parser}(${stringLiteral(value)})`
}

function emitParsedLimits(
  parser: 'parseDate' | 'parseTime',
  min: string | undefined,
  max: string | undefined,
  state: { isDisabled: ObjectEntry; isRequired: ObjectEntry }
) {
  return objectLiteral([state.isDisabled, state.isRequired, ['maxValue', emitLimit(parser, max)], ['minValue', emitLimit(parser, min)]])
}

function emitOptionsSource(field: FieldSpec & { options: SelectOptionSpec[] }, valueKey: 'id' | 'value') {
  return 'screenOptions' in field && field.screenOptions
    ? `options.${field.screenOptions?.key ?? field.name}`
    : emitOptions(field.options, valueKey, hasOptions(field) && field.dependsOn !== undefined)
}

function emitDependentProps(field: FieldSpec): ObjectEntry[] {
  if (!hasOptions(field)) return []
  const optionsSource: ObjectEntry = usesServerSearch(field)
    ? ['search', `options.${field.screenOptions?.key ?? field.name}`]
    : ['options', emitOptionsSource(field, 'id')]
  return [['dependsOn', optionalString(field.dependsOn)], optionsSource]
}

function emitFieldProps(field: FieldSpec): ObjectEntry[] {
  const isRequired: ObjectEntry = ['isRequired', field.required ? 'true' : undefined]
  const disabledWhen = [
    field.condition?.effect === 'enable' ? '!isEnabled' : null,
    field.screenControl ? `fields.${field.name}?.isDisabled` : null,
  ].filter(Boolean)
  const isDisabled: ObjectEntry = ['isDisabled', disabledWhen.length > 0 ? disabledWhen.join(' || ') : undefined]
  const state = { isDisabled, isRequired }

  if (hasOptions(field) && field.parameterOptions) {
    return [
      ['group', stringLiteral(field.parameterOptions.group)],
      isDisabled,
      isRequired,
      ['kind', stringLiteral(field.kind)],
      ['placeholder', 'placeholder' in field ? optionalString(field.placeholder) : undefined],
      ['showChips', field.kind === 'multiselect' && field.showChips ? 'true' : undefined],
    ]
  }

  switch (field.kind) {
    case 'text':
      return [
        [
          'inputProps',
          objectLiteral([
            ['autoComplete', optionalString(field.autoComplete ?? textFormats[field.inputType].autoComplete)],
            ['inputMode', optionalString(textFormats[field.inputType].inputMode)],
            ['placeholder', optionalString(field.placeholder)],
            ['type', optionalString(textFormats[field.inputType].htmlType)],
          ]),
        ],
        ['normalize', field.uppercase ? 'value => value.toUpperCase()' : undefined],
        ['normalizeOn', field.uppercase ? stringLiteral('change') : undefined],
        ['textFieldProps', objectLiteral([isDisabled, isRequired])],
      ]
    case 'password':
      return [
        ['autoComplete', stringLiteral(field.autoComplete)],
        ['placeholder', optionalString(field.placeholder)],
        ['textFieldProps', objectLiteral([isDisabled, isRequired])],
      ]
    case 'textarea':
      return [
        [
          'textAreaProps',
          objectLiteral([
            ['placeholder', optionalString(field.placeholder)],
            ['rows', String(field.rows)],
          ]),
        ],
        ['textFieldProps', objectLiteral([isDisabled, isRequired])],
      ]
    case 'richtext':
      return [
        isDisabled,
        ['minRows', field.rows === 5 ? undefined : String(field.rows)],
        ['placeholder', optionalString(field.placeholder)],
      ]
    case 'number':
      return [
        [
          'numberFieldProps',
          objectLiteral([
            ['formatOptions', field.integer ? '{ maximumFractionDigits: 0 }' : undefined],
            isDisabled,
            isRequired,
            ['maxValue', field.max === undefined ? undefined : String(field.max)],
            ['minValue', field.min === undefined ? undefined : String(field.min)],
            ['step', field.step === undefined ? undefined : String(field.step)],
          ]),
        ],
      ]
    case 'slider':
      return [
        [
          'sliderProps',
          objectLiteral([isDisabled, ['maxValue', String(field.max)], ['minValue', String(field.min)], ['step', String(field.step)]]),
        ],
      ]
    case 'checkbox':
      return [['checkboxProps', objectLiteral([isDisabled])]]
    case 'switch':
      return [['switchProps', objectLiteral([isDisabled])]]
    case 'select':
      return [
        ['emptyOption', field.required ? undefined : stringLiteral(field.placeholder ?? emptySelectLabel)],
        ...emitDependentProps(field),
        [
          'selectProps',
          objectLiteral([isDisabled, isRequired, ['placeholder', field.required ? optionalString(field.placeholder) : undefined]]),
        ],
      ]
    case 'autocomplete':
    case 'multiselect':
      return [
        ['autocompleteProps', objectLiteral([isDisabled, isRequired, ['placeholder', optionalString(field.placeholder)]])],
        ...emitDependentProps(field),
        ['selectionMode', field.kind === 'multiselect' ? stringLiteral('multiple') : undefined],
        ['showChips', field.kind === 'multiselect' && field.showChips ? 'true' : undefined],
      ]
    case 'radio':
    case 'checkboxGroup':
      return [
        ['dependsOn', optionalString(field.dependsOn)],
        ['groupProps', objectLiteral([isDisabled, isRequired])],
        ['options', emitOptionsSource(field, 'value')],
      ]
    case 'date':
      return [['datePickerProps', emitParsedLimits('parseDate', field.minDate, field.maxDate, state)]]
    case 'dateRange':
      return [['dateRangePickerProps', emitParsedLimits('parseDate', field.minDate, field.maxDate, state)]]
    case 'time':
      return [['timeFieldProps', emitParsedLimits('parseTime', field.minTime, field.maxTime, state)]]
    case 'otp':
      return [
        ['charset', field.charset === 'digits' ? undefined : stringLiteral(field.charset)],
        ['inputOTPProps', objectLiteral([isDisabled])],
        ['length', String(field.length)],
      ]
    case 'file':
      return [
        ['accept', `[${field.accept.map(stringLiteral).join(', ')}]`],
        ['maxFiles', String(field.maxFiles)],
        ['maxSize', `${field.maxSizeMb} * 1024 * 1024`],
        ['multiple', field.maxFiles > 1 ? 'true' : undefined],
      ]
  }
}

function emitSpanAttributes(span: FieldSpan) {
  const md = resolveSpan(span, 'md')
  const lg = resolveSpan(span, 'lg')
  const attributes = [
    span.base === 12 ? null : `base={${span.base}}`,
    md === span.base ? null : `md={${md}}`,
    lg === md ? null : `lg={${lg}}`,
  ]
  const present = attributes.filter(Boolean)
  return present.length > 0 ? ` ${present.join(' ')}` : ''
}

function indent(source: string, spaces: number) {
  return source
    .split('\n')
    .map(line => (line ? `${' '.repeat(spaces)}${line}` : line))
    .join('\n')
}

function emitCondition(field: FieldSpec, gridItem: string, names: { defaultsName: string; inputTypeName: string }, fields: FieldSpec[]) {
  const when = field.condition ? planCondition(field.condition.when, fields) : null
  if (!field.condition || !when) return gridItem

  const attributes = [
    field.condition.effect === 'enable' ? 'effect="enable"' : null,
    `name="${field.name}"`,
    `resetValue={${names.defaultsName}.${field.name}}`,
    `when={values => ${emitConditionMet(when)}}`,
  ].filter(Boolean)
  const open = `            <FormWhen<${names.inputTypeName}> ${attributes.join(' ')}>`
  const body =
    field.condition.effect === 'enable'
      ? `              {isEnabled => (
${indent(gridItem, 4)}
              )}`
      : indent(gridItem, 2)

  return `${open}
${body}
            </FormWhen>`
}

function emitItem(item: FormItemSpec, names: { defaultsName: string; inputTypeName: string }, fields: FieldSpec[]) {
  const { inputTypeName } = names
  if (!isFieldSpec(item)) {
    const attributes = [jsxTextAttribute('title', item.title), item.description ? jsxTextAttribute('description', item.description) : null]
      .filter(Boolean)
      .sort((left, right) => String(left).localeCompare(String(right)))
    return `            <FormGrid.Section ${attributes.join(' ')} />`
  }

  const { component } = fieldComponent(item)
  const props = emitFieldProps(item)
    .filter((entry): entry is [string, string] => entry[1] !== undefined)
    .map(([key, value]) => (value.startsWith('"') ? jsxTextAttribute(key, JSON.parse(value) as string) : `${key}={${value}}`))
  const state = `fields.${item.name}`
  const description = item.screenControl
    ? `description={${state}?.description${item.description ? ` ?? ${stringLiteral(item.description)}` : ''}}`
    : item.description
      ? jsxTextAttribute('description', item.description)
      : null
  const attributes = [description, jsxTextAttribute('label', item.label), `name="${item.name}"`, ...props]
    .filter(Boolean)
    .sort((left, right) => String(left).localeCompare(String(right)))
  const gridItem = emitCondition(
    item,
    `            <FormGrid.Item${emitSpanAttributes(item.span)}>
              <${component}<${inputTypeName}>
                ${attributes.join('\n                ')}
              />
            </FormGrid.Item>`,
    names,
    fields
  )

  return item.screenControl ? `            {${state}?.isHidden ? null : (\n${gridItem}\n            )}` : gridItem
}

/** Helper de cliente que envía el formulario y si recibe los valores o el registro de `to<X>FormPayload`. */
export type FormSubmitTarget = { helper: string; sendsPayload: boolean }

function resolveSubmitTarget(spec: FormSpec, existing: FormSubmitTarget | undefined): FormSubmitTarget | null {
  if (!spec.action.enabled) return null
  if (spec.action.source !== 'existing') return { helper: getFormNames(spec).actionHelperName, sendsPayload: false }
  if (!existing) throw new Error(`Falta resolver la action ${spec.action.existing ?? ''} que usa el formulario.`)
  return existing
}

export const defaultErrorTitle = 'No se pudo enviar'

// Sin un campo de usuario visible, el gestor de contraseñas no sabe a qué cuenta pertenece una contraseña nueva.
function needsHiddenUsername(fields: FieldSpec[]) {
  return (
    fields.some(field => field.kind === 'password' && field.autoComplete === 'new-password') &&
    !fields.some(field => field.kind === 'text' && field.inputType === 'email')
  )
}

export function emitComponentFile(spec: FormSpec, existingAction?: FormSubmitTarget) {
  const names = getFormNames(spec)
  const fields = getFields(spec)
  const usedComponents = [...new Map(fields.map(field => [fieldComponent(field).module, fieldComponent(field)])).values()]
  const controlledFields = fields.filter(field => field.screenControl)
  const typesByOptionKey = new Map<string, Set<string>>()
  const optionTypesByModule = new Map<string, Set<string>>()
  for (const field of fields) {
    if (!hasOptions(field) || !field.screenOptions) continue
    const key = field.screenOptions.key ?? field.name
    const type = usesServerSearch(field) ? 'FormAutocompleteSearch' : (screenOptionTypes[field.kind] as string)
    typesByOptionKey.set(key, (typesByOptionKey.get(key) ?? new Set()).add(usesServerSearch(field) ? type : `${type}[]`))
    const module = fieldComponents[field.kind].module
    optionTypesByModule.set(module, (optionTypesByModule.get(module) ?? new Set()).add(type))
  }
  const usesToday = fields.some(
    field => (field.kind === 'date' || field.kind === 'dateRange') && (field.minDate === 'today' || field.maxDate === 'today')
  )
  const dateHelpers = [
    usesToday && 'getLocalTimeZone',
    fields.some(
      field =>
        (field.kind === 'date' || field.kind === 'dateRange') && [field.minDate, field.maxDate].some(limit => limit && limit !== 'today')
    ) && 'parseDate',
    fields.some(field => field.kind === 'time' && (field.minTime || field.maxTime)) && 'parseTime',
    usesToday && 'today',
  ].filter(Boolean)
  const target = resolveSubmitTarget(spec, existingAction)
  const withAction = target !== null
  const schemaValues = [names.defaultsName, ...(target?.sendsPayload ? [names.payloadFunctionName] : []), names.schemaName]
  const imports = [
    ...(dateHelpers.length > 0 ? [`import { ${dateHelpers.join(', ')} } from '@internationalized/date'`] : []),
    `import type { ${names.inputTypeName} } from '@shared/schemas/${spec.feature}/${names.formName}-form.schema'`,
    `import { ${schemaValues.join(', ')} } from '@shared/schemas/${spec.feature}/${names.formName}-form.schema'`,
    ...(controlledFields.length > 0 ? ["import type { FormFieldState } from '@/shared/ui/form/form.types'"] : []),
    "import type { AppFormProps } from '@/shared/ui/form/app-form'",
    "import { AppForm } from '@/shared/ui/form/app-form'",
    ...[
      ...usedComponents,
      { component: 'FormActions, FormErrorAlert', module: 'form-feedback' },
      { component: 'FormGrid', module: 'form-grid' },
      ...(fields.some(field => field.condition) ? [{ component: 'FormWhen', module: 'form-when' }] : []),
    ]
      .sort((left, right) => left.module.localeCompare(right.module))
      .map(({ component, module }) => {
        const optionTypes = [...(optionTypesByModule.get(module) ?? [])].sort().map(type => `, type ${type}`)
        return `import { ${component}${optionTypes.join('')} } from '@/shared/ui/form/${module}'`
      }),
    ...(withAction ? ["import { withSuccessToast } from '@/shared/ui/toast/app-toast'"] : []),
    ...(target ? [`import { ${target.helper} } from '../lib/${spec.feature}.actions'`] : []),
  ]
  const propsName = `${names.componentName}Props`
  const submitActionType = `AppFormProps<${names.inputTypeName}>['submitAction']`
  const items = spec.items.map(item => emitItem(item, names, fields)).join('\n\n')
  const fieldsType =
    controlledFields.length > 0
      ? `  fields?: Partial<Record<${controlledFields.map(field => stringLiteral(field.name)).join(' | ')}, FormFieldState>>\n`
      : ''
  const optionsType = typesByOptionKey.size
    ? `  options: { ${[...typesByOptionKey].map(([key, types]) => `${key}: ${[...types].join(' & ')}`).join('; ')} }\n`
    : ''

  return `${generatedFileNotice(spec)}

${imports.join('\n')}

/** @public */
export type ${propsName} = {
  defaultValues?: Partial<${names.inputTypeName}>
${fieldsType}  onCancel?: () => void
  onSubmitted?: () => void
${optionsType}  submitAction${withAction ? '?' : ''}: ${submitActionType}
  submitLabel?: string
}

export function ${names.componentName}({
  defaultValues,
${controlledFields.length > 0 ? '  fields = {},\n' : ''}  onCancel,
  onSubmitted,
${typesByOptionKey.size > 0 ? '  options,\n' : ''}  submitAction,
  submitLabel = ${stringLiteral(spec.submitLabel)},
}: ${propsName}) {
  const resolvedDefaultValues: ${names.inputTypeName} = {
    ...${names.defaultsName},
    ...defaultValues,
  }
${target ? `  const resolvedSubmitAction: ${submitActionType} = submitAction ?? withSuccessToast(values => ${target.helper}(${target.sendsPayload ? `${names.payloadFunctionName}(values)` : 'values'}))\n` : ''}
  return (
    <AppForm<${names.inputTypeName}>
      defaultValues={resolvedDefaultValues}
${controlledFields.length > 0 ? '      fields={fields}\n' : ''}      onSuccess={() => {
        onSubmitted?.()
      }}
      schema={${names.schemaName}}
      submitAction={${withAction ? 'resolvedSubmitAction' : 'submitAction'}}
    >
      {({ state }) => (
        <>
${needsHiddenUsername(fields) ? '          <input autoComplete="username" hidden name="username" type="text" />\n' : ''}          <FormErrorAlert state={state} ${jsxTextAttribute('title', spec.errorTitle ?? defaultErrorTitle)} />

          <FormGrid>
${items}
          </FormGrid>

          <FormActions onCancel={onCancel} submitLabel={submitLabel} />
        </>
      )}
    </AppForm>
  )
}
`
}

export function emitUsageSnippet(spec: Pick<FormSpec, 'action' | 'description' | 'feature' | 'name' | 'title'>) {
  const names = getFormNames(spec)
  const form = spec.action.enabled
    ? `<${names.componentName} onSubmitted={() => {}} />`
    : `<${names.componentName} submitAction={async () => ({ status: 'success', message: 'Formulario enviado.' })} />`
  const attributes = [spec.description ? jsxTextAttribute('description', spec.description) : null, jsxTextAttribute('title', spec.title)]
    .filter(Boolean)
    .join(' ')

  return {
    code: `<SectionCard ${attributes}>\n  ${form}\n</SectionCard>`,
    imports: `import { ${names.componentName} } from '@/features/${spec.feature}/components/${names.formName}-form'\nimport { SectionCard } from '@/shared/ui/section-card'`,
  }
}
