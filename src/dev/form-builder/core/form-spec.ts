import { z } from 'zod'
import { nbasePermissions } from '../../../../shared/generated/nbase-permissions'
import { parameterCodeSchema, parameterGroupSchema } from '../../../../shared/schemas/core/parameter-options.schema'
import { isValidUuid } from '../../../../shared/schemas/core/string-formats'
import { textFormatIds } from './text-formats'

export const formSpecVersion = 1
const gridColumnCount = 12
export const fileTypeOptions = ['application/pdf', 'image/png', 'image/jpeg'] as const

const identifierPattern = /^[a-z][a-zA-Z0-9]*$/
const kebabPattern = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/
const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/
const dateLimitSchema = z.union([z.string().regex(isoDatePattern), z.literal('today')]).optional()
const isoTimePattern = /^([01]\d|2[0-3]):[0-5]\d$/
const optionValuePattern = /^[a-zA-Z0-9_-]+$/
const bodyEndpointPattern = /^(POST|PUT|PATCH) \/\S*$/
const actionReferencePattern = /^[a-z][a-zA-Z0-9]*\.[a-zA-Z][a-zA-Z0-9]*$/

function isValidRegexSource(source: string) {
  try {
    new RegExp(source)
    return true
  } catch {
    return false
  }
}

const textSchema = (max: number) => z.string().trim().min(1).max(max)
const optionalTextSchema = (max: number) => z.string().trim().max(max).optional()
const lengthSchema = z.number().int().min(0).max(10_000).optional()
const spanValueSchema = z.number().int().min(1).max(gridColumnCount)
/** Columnas que ocupa el campo por tamaño de contenedor; `md` y `lg` heredan del tamaño anterior. */
const spanSchema = z.object({
  base: spanValueSchema,
  lg: spanValueSchema.optional(),
  md: spanValueSchema.optional(),
})

const patternSchema = z
  .object({
    source: z
      .string()
      .min(1)
      .max(300)
      .refine(source => !/[\r\n]/.test(source), 'La expresión regular no puede tener saltos de línea.')
      .refine(isValidRegexSource, 'La expresión regular no es válida.'),
    message: textSchema(200),
  })
  .optional()

const selectionCountSchema = z.number().int().min(1).max(50).optional()

const optionKeySchema = z.string().max(48).regex(identifierPattern).optional()

const screenOptionsSchema = z
  .discriminatedUnion('valueFormat', [
    z.object({ key: optionKeySchema, valueFormat: z.literal('uuid'), search: z.boolean().optional() }),
    z.object({
      key: optionKeySchema,
      valueFormat: z.literal('text'),
      maxLength: z.number().int().min(1).max(500),
      search: z.boolean().optional(),
    }),
  ])
  .optional()

const parameterOptionsSchema = z
  .object({
    group: parameterGroupSchema,
    maxLength: z.number().int().min(1).max(50).optional(),
  })
  .optional()

const optionSchema = z.object({
  value: z.string().trim().min(1).max(60).regex(optionValuePattern, 'Usa letras, números, guiones o guiones bajos.'),
  label: textSchema(120),
  description: optionalTextSchema(200),
  /** Con `dependsOn`, el valor de la opción del campo padre a la que pertenece. */
  parent: z.string().max(60).optional(),
})

const optionsSchema = z.array(optionSchema).max(200)

const conditionSchema = z.object({
  field: z.string().regex(identifierPattern),
  operator: z.enum(['isTrue', 'isFalse', 'equals', 'notEquals', 'filled']),
  value: z.string().max(120).optional(),
})

/** Muestra o habilita el campo solo mientras se cumple la condición; fuera de ella vuelve a su valor por defecto. */
const fieldConditionSchema = z
  .object({
    effect: z.enum(['show', 'enable']),
    when: conditionSchema,
  })
  .optional()

const fieldBase = {
  id: z.string().min(1).max(64),
  name: z.string().max(48).regex(identifierPattern, 'Usa camelCase: letras y números, empezando en minúscula.'),
  label: textSchema(120),
  description: optionalTextSchema(240),
  span: spanSchema,
  required: z.boolean(),
  requiredMessage: optionalTextSchema(200),
  screenControl: z.boolean().optional(),
  condition: fieldConditionSchema,
}

const dependsOnSchema = z.string().regex(identifierPattern).optional()

const textFieldSchema = z.object({
  ...fieldBase,
  kind: z.literal('text'),
  inputType: z.enum(textFormatIds),
  placeholder: optionalTextSchema(120),
  defaultValue: z.string().max(500),
  trim: z.boolean(),
  uppercase: z.boolean().optional(),
  autoComplete: z.literal('off').optional(),
  minLength: lengthSchema,
  maxLength: lengthSchema,
  pattern: patternSchema,
})

const passwordFieldSchema = z.object({
  ...fieldBase,
  kind: z.literal('password'),
  autoComplete: z.enum(['current-password', 'new-password']),
  backendPolicy: z.boolean().optional(),
  strongPassword: z.boolean().optional(),
  placeholder: optionalTextSchema(120),
  minLength: lengthSchema,
  maxLength: lengthSchema,
  pattern: patternSchema,
})

const textareaFieldSchema = z.object({
  ...fieldBase,
  kind: z.literal('textarea'),
  placeholder: optionalTextSchema(120),
  defaultValue: z.string().max(2000),
  rows: z.number().int().min(2).max(20),
  trim: z.boolean(),
  minLength: lengthSchema,
  maxLength: lengthSchema,
})

const richtextFieldSchema = z.object({
  ...fieldBase,
  kind: z.literal('richtext'),
  placeholder: optionalTextSchema(120),
  defaultValue: z.string().max(5000),
  rows: z.number().int().min(3).max(20),
  minLength: lengthSchema,
  maxLength: lengthSchema,
})

const numberFieldSchema = z.object({
  ...fieldBase,
  kind: z.literal('number'),
  defaultValue: z.number().nullable(),
  integer: z.boolean(),
  min: z.number().optional(),
  max: z.number().optional(),
  step: z.number().positive().optional(),
})

const checkboxFieldSchema = z.object({
  ...fieldBase,
  kind: z.literal('checkbox'),
  defaultValue: z.boolean(),
})

const switchFieldSchema = z.object({
  ...fieldBase,
  kind: z.literal('switch'),
  defaultValue: z.boolean(),
})

const selectFieldSchema = z.object({
  ...fieldBase,
  kind: z.literal('select'),
  parameterOptions: parameterOptionsSchema,
  screenOptions: screenOptionsSchema,
  dependsOn: dependsOnSchema,
  options: optionsSchema,
  defaultValue: z.string().nullable(),
  placeholder: optionalTextSchema(120),
})

const autocompleteFieldSchema = z.object({
  ...fieldBase,
  kind: z.literal('autocomplete'),
  parameterOptions: parameterOptionsSchema,
  screenOptions: screenOptionsSchema,
  dependsOn: dependsOnSchema,
  options: optionsSchema,
  defaultValue: z.string().nullable(),
  placeholder: optionalTextSchema(120),
})

const multiselectFieldSchema = z.object({
  ...fieldBase,
  kind: z.literal('multiselect'),
  parameterOptions: parameterOptionsSchema,
  screenOptions: screenOptionsSchema,
  dependsOn: dependsOnSchema,
  options: optionsSchema,
  defaultValue: z.array(z.string()).max(200),
  placeholder: optionalTextSchema(120),
  showChips: z.boolean().optional(),
  minSelected: selectionCountSchema,
  maxSelected: selectionCountSchema,
})

const checkboxGroupFieldSchema = z.object({
  ...fieldBase,
  kind: z.literal('checkboxGroup'),
  parameterOptions: parameterOptionsSchema,
  screenOptions: screenOptionsSchema,
  dependsOn: dependsOnSchema,
  options: optionsSchema,
  defaultValue: z.array(z.string()).max(200),
  minSelected: selectionCountSchema,
  maxSelected: selectionCountSchema,
})

const radioFieldSchema = z.object({
  ...fieldBase,
  kind: z.literal('radio'),
  parameterOptions: parameterOptionsSchema,
  screenOptions: screenOptionsSchema,
  dependsOn: dependsOnSchema,
  options: optionsSchema,
  // Los specs anteriores guardaban `''` para un grupo de radio sin opción elegida.
  defaultValue: z.preprocess(value => (value === '' ? null : value), z.string().nullable()),
})

const dateFieldSchema = z.object({
  ...fieldBase,
  kind: z.literal('date'),
  minDate: dateLimitSchema,
  maxDate: dateLimitSchema,
})

const dateRangeFieldSchema = z.object({
  ...fieldBase,
  kind: z.literal('dateRange'),
  minDate: dateLimitSchema,
  maxDate: dateLimitSchema,
})

const timeFieldSchema = z.object({
  ...fieldBase,
  kind: z.literal('time'),
  minTime: z.string().regex(isoTimePattern).optional(),
  maxTime: z.string().regex(isoTimePattern).optional(),
})

const sliderFieldSchema = z.object({
  ...fieldBase,
  kind: z.literal('slider'),
  min: z.number(),
  max: z.number(),
  step: z.number().positive(),
  defaultValue: z.number(),
})

const otpFieldSchema = z.object({
  ...fieldBase,
  kind: z.literal('otp'),
  length: z.number().int().min(4).max(8),
  charset: z.enum(['digits', 'alphanumeric']),
})

const fileFieldSchema = z.object({
  ...fieldBase,
  kind: z.literal('file'),
  accept: z.array(z.enum(fileTypeOptions)).min(1),
  maxFiles: z.number().int().min(1).max(10),
  maxSizeMb: z.number().int().min(1).max(20),
})

const sectionSchema = z.object({
  id: z.string().min(1).max(64),
  kind: z.literal('section'),
  title: textSchema(120),
  description: optionalTextSchema(240),
})

export const fieldSpecSchema = z.discriminatedUnion('kind', [
  textFieldSchema,
  passwordFieldSchema,
  textareaFieldSchema,
  richtextFieldSchema,
  numberFieldSchema,
  checkboxFieldSchema,
  switchFieldSchema,
  selectFieldSchema,
  autocompleteFieldSchema,
  multiselectFieldSchema,
  checkboxGroupFieldSchema,
  radioFieldSchema,
  dateFieldSchema,
  dateRangeFieldSchema,
  timeFieldSchema,
  sliderFieldSchema,
  otpFieldSchema,
  fileFieldSchema,
])

const formItemSchema = z.union([fieldSpecSchema, sectionSchema])

const compareRuleSchema = z.object({
  id: z.string().min(1).max(64),
  kind: z.literal('compare'),
  left: z.string().regex(identifierPattern),
  operator: z.enum(['equals', 'notEquals', 'lt', 'lte', 'gt', 'gte']),
  right: z.string().regex(identifierPattern),
  message: textSchema(200),
})

const requiredWhenRuleSchema = z.object({
  id: z.string().min(1).max(64),
  kind: z.literal('requiredWhen'),
  field: z.string().regex(identifierPattern),
  when: conditionSchema,
  message: textSchema(200),
})

const formRuleSchema = z.discriminatedUnion('kind', [compareRuleSchema, requiredWhenRuleSchema])

const actionSources = ['example', 'endpoint', 'existing'] as const

const actionSchema = z.object({
  enabled: z.boolean(),
  // Los formularios guardados antes de existir el origen generan la action de ejemplo.
  source: z.enum(actionSources).default('example'),
  name: z.string().regex(kebabPattern).max(60),
  /** Con `source: 'endpoint'`, el endpoint del contrato de NBase que llama la action nueva. */
  endpoint: z.string().regex(bodyEndpointPattern).max(200).optional(),
  /** Con `source: 'existing'`, el nombre de la action que usa el formulario (`feature.accion`). */
  existing: z.string().regex(actionReferencePattern).max(120).optional(),
  access: z.enum(['public', 'protected']),
  roles: z.array(z.string().regex(/^[a-zA-Z][a-zA-Z0-9]*$/)).max(20),
  // Los formularios guardados antes de existir este campo no lo tienen.
  permissions: z.array(z.enum(nbasePermissions)).max(20).default([]),
})

export type FieldSpec = z.infer<typeof fieldSpecSchema>
export type FieldKind = FieldSpec['kind']
export type FieldSpecOf<K extends FieldKind> = Extract<FieldSpec, { kind: K }>
export type SectionSpec = z.infer<typeof sectionSchema>
export type FormItemSpec = z.infer<typeof formItemSchema>
export type FormRuleSpec = z.infer<typeof formRuleSchema>
export type CompareRuleSpec = z.infer<typeof compareRuleSchema>
export type RequiredWhenRuleSpec = z.infer<typeof requiredWhenRuleSchema>
export type SelectOptionSpec = z.infer<typeof optionSchema>
export type ConditionSpec = z.infer<typeof conditionSchema>
export type FieldConditionSpec = NonNullable<z.infer<typeof fieldConditionSchema>>

/** Campos que usa una regla y el papel de cada uno, para resaltarlos en el lienzo. */
export function getRuleFieldRoles(rule: FormRuleSpec): Array<{ name: string; role: string }> {
  return rule.kind === 'compare'
    ? [
        { name: rule.left, role: 'campo' },
        { name: rule.right, role: 'comparado con' },
      ]
    : [
        { name: rule.field, role: 'obligatorio' },
        { name: rule.when.field, role: 'condición' },
      ]
}

export function isFieldSpec(item: FormItemSpec): item is FieldSpec {
  return item.kind !== 'section'
}

export function getFields(spec: Pick<FormSpec, 'items'>) {
  return spec.items.filter(isFieldSpec)
}

export const orderedFieldKinds: ReadonlySet<FieldKind> = new Set(['number', 'slider', 'date', 'time'])
export const equatableFieldKinds: ReadonlySet<FieldKind> = new Set([
  'text',
  'password',
  'textarea',
  'otp',
  'number',
  'slider',
  'select',
  'autocomplete',
  'radio',
  'date',
  'time',
])
export const stringValueFieldKinds: ReadonlySet<FieldKind> = new Set([
  'text',
  'password',
  'textarea',
  'otp',
  'select',
  'autocomplete',
  'radio',
])

export function getComparisonCategory(kind: FieldKind) {
  if (kind === 'number' || kind === 'slider') return 'number'
  return kind === 'date' || kind === 'time' ? kind : 'string'
}

export type OptionFieldSpec = FieldSpecOf<'select' | 'autocomplete' | 'multiselect' | 'checkboxGroup' | 'radio'>

export function hasOptions(field: FieldSpec): field is OptionFieldSpec {
  return 'options' in field
}

export function hasDynamicOptions(field: OptionFieldSpec) {
  return Boolean(field.screenOptions || field.parameterOptions)
}

export function screenOptionFieldNames(fields: FieldSpec[]) {
  return [...new Set(fields.flatMap(field => (hasOptions(field) && field.screenOptions ? [field.screenOptions.key ?? field.name] : [])))]
}

/** Campos de un solo valor de texto: los que un campo dependiente puede tener como padre. */
export const parentFieldKinds: ReadonlySet<FieldKind> = new Set(['select', 'autocomplete', 'radio'])

export function isBooleanField(field: FieldSpec) {
  return field.kind === 'checkbox' || field.kind === 'switch'
}

/** Campos de los que depende otro: su condición y el padre de sus opciones. */
function getFieldDependencies(field: FieldSpec) {
  return [field.condition?.when.field, 'dependsOn' in field ? field.dependsOn : undefined].filter(
    (name): name is string => name !== undefined
  )
}

function findDependencyCycle(fields: FieldSpec[]) {
  const dependencies = new Map(fields.map(field => [field.name, getFieldDependencies(field)]))
  const finished = new Set<string>()

  const visit = (name: string, path: string[]): string[] | null => {
    if (path.includes(name)) return [...path.slice(path.indexOf(name)), name]
    if (finished.has(name)) return null
    for (const next of dependencies.get(name) ?? []) {
      const cycle = visit(next, [...path, name])
      if (cycle) return cycle
    }
    finished.add(name)
    return null
  }

  for (const field of fields) {
    const cycle = visit(field.name, [])
    if (cycle) return cycle
  }
  return null
}

function checkFormConsistency(spec: z.infer<typeof formSpecBaseSchema>, context: z.RefinementCtx) {
  const issue = (path: PropertyKey[], message: string) => context.addIssue({ code: 'custom', message, path })
  const fields = getFields(spec)
  const fieldsByName = new Map(fields.map(field => [field.name, field]))
  const seenIds = new Set<string>()
  const seenNames = new Set<string>()
  const searchByOptionKey = new Map<string, boolean>()

  const checkCondition = (path: PropertyKey[], target: string, when: ConditionSpec) => {
    const source = fieldsByName.get(when.field)

    if (!source) {
      issue([...path, 'field'], 'La condición usa un campo que no existe.')
      return
    }

    if (target === when.field) {
      issue([...path, 'field'], 'Un campo no puede depender de sí mismo.')
    }

    const isBooleanOperator = when.operator === 'isTrue' || when.operator === 'isFalse'

    if (isBooleanField(source) !== isBooleanOperator) {
      issue([...path, 'operator'], isBooleanField(source) ? 'Usa "activado" o "desactivado".' : 'Ese operador es solo para casillas.')
    }

    const isValueOperator = when.operator === 'equals' || when.operator === 'notEquals'

    if (isValueOperator && !stringValueFieldKinds.has(source.kind)) {
      issue([...path, 'operator'], 'Con este tipo de campo usa "tiene valor".')
    } else if (isValueOperator && !when.value) {
      issue([...path, 'value'], 'Indica el valor a comparar.')
    }
  }

  if (spec.action.enabled && spec.action.source === 'endpoint') {
    if (!spec.action.endpoint) issue(['action', 'endpoint'], 'Elige el endpoint del backend.')
    if (spec.action.access === 'public') issue(['action', 'access'], 'Una action que llama al backend usa la sesión: debe ser protegida.')
  }
  if (spec.action.enabled && spec.action.source === 'existing' && !spec.action.existing) {
    issue(['action', 'existing'], 'Elige la action que usa el formulario.')
  }

  spec.items.forEach((item, index) => {
    if (seenIds.has(item.id)) {
      issue(['items', index, 'id'], `Id duplicado: ${item.id}.`)
    }
    seenIds.add(item.id)

    if (!isFieldSpec(item)) {
      return
    }

    if (seenNames.has(item.name)) {
      issue(['items', index, 'name'], `Ya existe un campo llamado "${item.name}".`)
    }
    seenNames.add(item.name)

    if (item.condition) {
      checkCondition(['items', index, 'condition', 'when'], item.name, item.condition.when)

      if (item.kind === 'file' && item.condition.effect === 'enable') {
        issue(['items', index, 'condition', 'effect'], 'Un campo de archivo no se deshabilita: usa "Mostrar si…".')
      }
    }

    if (hasOptions(item) && item.screenOptions) {
      const key = item.screenOptions.key ?? item.name
      const search = Boolean(item.screenOptions.search)
      if (searchByOptionKey.has(key) && searchByOptionKey.get(key) !== search) {
        issue(['items', index, 'screenOptions', 'key'], 'Usa claves distintas para una lista de opciones y una búsqueda en el servidor.')
      }
      searchByOptionKey.set(key, search)
    }
    if (hasOptions(item) && item.screenOptions?.search && item.kind !== 'autocomplete' && item.kind !== 'multiselect') {
      issue(['items', index, 'screenOptions', 'search'], 'Solo una lista con búsqueda busca las opciones en el servidor.')
    }

    if (hasOptions(item) && item.dependsOn) {
      const parent = fieldsByName.get(item.dependsOn)

      if (!parent || item.dependsOn === item.name) {
        issue(['items', index, 'dependsOn'], 'Elige otro campo de la lista como padre.')
      } else if (!parentFieldKinds.has(parent.kind)) {
        issue(['items', index, 'dependsOn'], 'El campo padre debe ser una lista, una lista con búsqueda o un grupo de opciones.')
      } else if (!item.screenOptions) {
        const parentValues = hasOptions(parent) && !hasDynamicOptions(parent) ? parent.options.map(option => option.value) : null

        if (!parentValues) {
          issue(['items', index, 'dependsOn'], 'Con un padre de opciones dinámicas, las opciones de este campo deben llegar por props.')
        } else {
          item.options.forEach((option, optionIndex) => {
            if (!option.parent || !parentValues.includes(option.parent)) {
              issue(['items', index, 'options', optionIndex, 'parent'], `Elige a qué opción de "${parent.label}" pertenece.`)
            }
          })
        }
      }
    }

    if ('minLength' in item && item.minLength !== undefined && item.maxLength !== undefined && item.minLength > item.maxLength) {
      issue(['items', index, 'minLength'], 'La longitud mínima supera a la máxima.')
    }

    if (item.kind === 'number' && item.min !== undefined && item.max !== undefined && item.min > item.max) {
      issue(['items', index, 'min'], 'El mínimo supera al máximo.')
    }

    if (
      (item.kind === 'date' || item.kind === 'dateRange') &&
      item.minDate &&
      item.maxDate &&
      item.minDate !== 'today' &&
      item.maxDate !== 'today' &&
      item.minDate > item.maxDate
    ) {
      issue(['items', index, 'minDate'], 'La fecha mínima es posterior a la máxima.')
    }

    if (item.kind === 'time' && item.minTime && item.maxTime && item.minTime > item.maxTime) {
      issue(['items', index, 'minTime'], 'La hora mínima es posterior a la máxima.')
    }

    if (item.kind === 'slider') {
      if (item.min >= item.max) {
        issue(['items', index, 'min'], 'El mínimo debe ser menor que el máximo.')
      } else if (item.defaultValue < item.min || item.defaultValue > item.max) {
        issue(['items', index, 'defaultValue'], 'El valor por defecto debe estar entre el mínimo y el máximo.')
      }
    }

    if (item.kind === 'multiselect' || item.kind === 'checkboxGroup') {
      if (item.minSelected !== undefined && item.maxSelected !== undefined && item.minSelected > item.maxSelected) {
        issue(['items', index, 'minSelected'], 'El mínimo de opciones supera al máximo.')
      }

      if (!hasDynamicOptions(item) && item.minSelected !== undefined && item.minSelected > item.options.length) {
        issue(['items', index, 'minSelected'], 'El mínimo de opciones supera la cantidad de opciones.')
      }
    }

    if (hasOptions(item)) {
      if (item.parameterOptions) {
        if (item.screenOptions) {
          issue(['items', index, 'parameterOptions'], 'Elige un solo origen de las opciones.')
        }
        if (hasOptions(item) && item.dependsOn) {
          issue(['items', index, 'dependsOn'], 'Las paramétricas usan un grupo fijo; no dependen de otro campo.')
        }
        const defaults = Array.isArray(item.defaultValue) ? item.defaultValue : item.defaultValue ? [item.defaultValue] : []
        if (
          defaults.some(
            value =>
              !parameterCodeSchema.safeParse(value).success ||
              (item.parameterOptions?.maxLength !== undefined && value.length > item.parameterOptions.maxLength)
          )
        ) {
          issue(['items', index, 'defaultValue'], 'El valor por defecto debe cumplir el formato y la longitud máxima del código.')
        }
        return
      }
      if (item.options.length === 0 && !item.screenOptions) {
        issue(['items', index, 'options'], 'Agrega al menos 1 opción.')
      }
      const values = item.options.map(option => option.value)

      if (new Set(values).size !== values.length) {
        issue(['items', index, 'options'], 'Los valores de las opciones deben ser únicos.')
      }

      if (item.screenOptions?.valueFormat === 'uuid') {
        item.options.forEach((option, optionIndex) => {
          if (!isValidUuid(option.value)) issue(['items', index, 'options', optionIndex, 'value'], 'Usa un UUID.')
        })
      }

      const defaults = Array.isArray(item.defaultValue) ? item.defaultValue : item.defaultValue ? [item.defaultValue] : []

      if (defaults.some(value => !values.includes(value))) {
        issue(['items', index, 'defaultValue'], 'El valor por defecto no está entre las opciones.')
      }
    }
  })

  spec.rules.forEach((rule, index) => {
    if (rule.kind === 'compare') {
      const left = fieldsByName.get(rule.left)
      const right = fieldsByName.get(rule.right)

      if (!left || !right) {
        issue(['rules', index], 'La regla compara un campo que no existe.')
        return
      }

      if (rule.left === rule.right) {
        issue(['rules', index], 'La regla compara un campo consigo mismo.')
      }

      const isEquality = rule.operator === 'equals' || rule.operator === 'notEquals'
      const allowedKinds = isEquality ? equatableFieldKinds : orderedFieldKinds

      if (!allowedKinds.has(left.kind) || !allowedKinds.has(right.kind)) {
        issue(
          ['rules', index],
          isEquality ? 'Estos tipos de campo no se comparan por igualdad.' : 'Solo se ordenan números, fechas u horas.'
        )
      } else if (getComparisonCategory(left.kind) !== getComparisonCategory(right.kind)) {
        issue(['rules', index], 'Solo se comparan campos del mismo tipo de valor.')
      }
      return
    }

    if (!fieldsByName.has(rule.field) || !fieldsByName.has(rule.when.field)) {
      issue(['rules', index], 'La regla usa un campo que no existe.')
      return
    }

    checkCondition(['rules', index, 'when'], rule.field, rule.when)
  })

  const cycle = findDependencyCycle(fields)

  if (cycle) {
    issue(['items'], `Las condiciones y dependencias forman un ciclo: ${cycle.join(' → ')}.`)
  }
}

const formSpecBaseSchema = z.object({
  version: z.literal(formSpecVersion),
  feature: z.string().regex(kebabPattern).max(60),
  name: z.string().regex(kebabPattern).max(60),
  title: textSchema(120),
  description: optionalTextSchema(240),
  submitLabel: textSchema(60),
  /** Título del aviso cuando el envío falla; sin él, "No se pudo enviar". */
  errorTitle: optionalTextSchema(80),
  action: actionSchema,
  items: z.array(formItemSchema).min(1, 'Agrega al menos un campo.').max(80),
  rules: z.array(formRuleSchema).max(30),
})

export const formSpecSchema = formSpecBaseSchema
  .superRefine(checkFormConsistency)
  .refine(spec => spec.items.some(isFieldSpec), { message: 'Agrega al menos un campo.', path: ['items'] })

export type FormSpec = z.infer<typeof formSpecSchema>
