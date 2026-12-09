import { FORM_REQUIRED_MESSAGE, maxLengthMessage } from '../../../../shared/messages/common'
import type { CompareRuleSpec, ConditionSpec, FieldSpec, FieldSpecOf, FormSpec, OptionFieldSpec } from './form-spec'
import { getComparisonCategory, getFields, hasOptions } from './form-spec'
import { type StringFormatValidator, textFormats } from './text-formats'

// Representación intermedia de las validaciones. La consumen el schema de la vista previa
// (runtime-schema.ts) y el código generado (emit-schema.ts); así ambos aplican las mismas reglas.

type Check = { message: string; value: number }

type StringCheck =
  | { kind: 'minLength'; message: string; value: number }
  | { kind: 'maxLength'; message: string; value: number }
  | { kind: 'pattern'; message: string; source: string }
  | { kind: 'format'; message: string; validator: StringFormatValidator }

type Limit = { message: string; value: string }

type ScreenValueFormat = { format: 'uuid' } | { format: 'text'; maxLength: Check } | { format: 'parameterCode'; maxLength?: Check }

export type FieldPlan =
  | { type: 'string'; checks: StringCheck[]; letterCase?: 'lower' | 'upper'; required?: string; trim: boolean }
  | { type: 'passwordPolicy'; required: boolean }
  | ({ type: 'screenValue'; nullable: boolean; required?: string } & ScreenValueFormat)
  | ({ type: 'screenValues'; max?: Check; min?: Check; required?: string } & ScreenValueFormat)
  | { type: 'number'; integer?: string; max?: Check; min?: Check; nullable: boolean; required?: string }
  | { type: 'boolean'; mustBeTrue?: string }
  | { type: 'enum'; nullable: boolean; required?: string; values: string[] }
  | { type: 'enumArray'; max?: Check; min?: Check; required?: string; values: string[] }
  | { type: 'date'; maxDate?: Limit; minDate?: Limit; required?: string }
  | { type: 'dateRange'; maxDate?: Limit; minDate?: Limit; required?: string }
  | { type: 'time'; maxTime?: Limit; minTime?: Limit; required?: string }
  | { type: 'files'; accept: string[]; maxFiles: Check; maxSizeBytes: number; required?: string }

export type ValueShape = 'string' | 'nullable' | 'boolean' | 'array'

export type RulePlan =
  | {
      kind: 'compare'
      left: string
      message: string
      operator: CompareRuleSpec['operator']
      path: string
      valueType: 'number' | 'date' | 'time' | 'value'
      right: string
    }
  | {
      kind: 'requiredWhen'
      field: string
      fieldShape: ValueShape
      message: string
      when: PlannedCondition
    }

export type PlannedCondition = ConditionSpec & { shape: ValueShape }

function formatIsoDate(isoDate: string) {
  const [year, month, day] = isoDate.split('-')
  return `${day}/${month}/${year}`
}

function dateLimit(value: string | undefined, messages: { date: (formatted: string) => string; today: string }): Limit | undefined {
  if (!value) return undefined
  return { message: value === 'today' ? messages.today : messages.date(formatIsoDate(value)), value }
}

function requiredMessage(field: FieldSpec, fallback: string) {
  return field.required ? field.requiredMessage || fallback : undefined
}

function planSelectionCount(field: Extract<FieldSpec, { kind: 'multiselect' | 'checkboxGroup' }>) {
  const plural = (count: number) => (count === 1 ? '1 opción' : `${count} opciones`)

  return {
    max: field.maxSelected ? { message: `Selecciona como máximo ${plural(field.maxSelected)}.`, value: field.maxSelected } : undefined,
    min: field.minSelected ? { message: `Selecciona al menos ${plural(field.minSelected)}.`, value: field.minSelected } : undefined,
  }
}

function planOtpChecks(field: Extract<FieldSpec, { kind: 'otp' }>): StringCheck[] {
  const lengthMessage = `Ingresa los ${field.length} caracteres del código.`

  return [
    { kind: 'minLength', message: lengthMessage, value: field.length },
    { kind: 'maxLength', message: lengthMessage, value: field.length },
    field.charset === 'digits'
      ? { kind: 'pattern', message: 'Usa solo números.', source: '^\\d+$' }
      : { kind: 'pattern', message: 'Usa solo letras y números.', source: '^[a-zA-Z0-9]+$' },
  ]
}

function planStringChecks(field: Extract<FieldSpec, { kind: 'text' | 'password' | 'textarea' | 'richtext' }>): StringCheck[] {
  const checks: StringCheck[] = []

  if (field.minLength) {
    checks.push({ kind: 'minLength', message: `Escribe al menos ${field.minLength} caracteres.`, value: field.minLength })
  }

  if (field.maxLength) {
    checks.push({ kind: 'maxLength', message: maxLengthMessage(field.maxLength), value: field.maxLength })
  }

  const formatCheck = field.kind === 'text' ? textFormats[field.inputType].check : undefined
  if (field.kind === 'text' && formatCheck && (field.inputType === 'email' || !field.pattern)) {
    checks.push(
      'validator' in formatCheck
        ? { kind: 'format', message: formatCheck.message, validator: formatCheck.validator }
        : { kind: 'pattern', message: formatCheck.message, source: formatCheck.pattern }
    )
  }

  if (field.kind === 'password' && field.strongPassword) {
    checks.push({
      kind: 'format',
      message: 'Usa al menos 8 caracteres con mayúscula, minúscula, número y un símbolo como !, # o $.',
      validator: 'isValidStrongPassword',
    })
  }

  if ('pattern' in field && field.pattern) {
    checks.push({ kind: 'pattern', message: field.pattern.message, source: field.pattern.source })
  }

  return checks
}

function screenValueFormat(screenOptions: NonNullable<OptionFieldSpec['screenOptions']>): ScreenValueFormat {
  if (screenOptions.valueFormat === 'uuid') return { format: 'uuid' }
  return { format: 'text', maxLength: { message: maxLengthMessage(screenOptions.maxLength), value: screenOptions.maxLength } }
}

function planScreenOptions(field: OptionFieldSpec): FieldPlan | null {
  const format: ScreenValueFormat | null = field.parameterOptions
    ? {
        format: 'parameterCode',
        maxLength:
          field.parameterOptions.maxLength === undefined
            ? undefined
            : {
                message: maxLengthMessage(field.parameterOptions.maxLength),
                value: field.parameterOptions.maxLength,
              },
      }
    : field.screenOptions
      ? screenValueFormat(field.screenOptions)
      : null
  if (!format) return null

  if (field.kind === 'multiselect' || field.kind === 'checkboxGroup') {
    return {
      type: 'screenValues',
      ...format,
      ...planSelectionCount(field),
      required: requiredMessage(field, 'Selecciona al menos una opción.'),
    }
  }

  return {
    type: 'screenValue',
    ...format,
    nullable: true,
    required: requiredMessage(field, 'Selecciona una opción.'),
  }
}

function letterCaseOf(field: FieldSpecOf<'text'>) {
  if (field.uppercase) return 'upper'
  return field.inputType === 'email' ? 'lower' : undefined
}

/**
 * Un campo con condición se valida como opcional: mientras está oculto o deshabilitado vuelve a su valor
 * por defecto, y su obligatoriedad pasa a una regla que solo aplica cuando la condición se cumple.
 */
export function planField(field: FieldSpec): FieldPlan {
  return planBaseField(field.condition ? { ...field, required: false } : field)
}

function requiredMessageOf(plan: FieldPlan) {
  if (plan.type === 'boolean') return plan.mustBeTrue
  if (plan.type === 'passwordPolicy') return plan.required ? 'Ingresa la contraseña.' : undefined
  return plan.required
}

function planBaseField(field: FieldSpec): FieldPlan {
  const screenPlan = hasOptions(field) ? planScreenOptions(field) : null
  if (screenPlan) return screenPlan

  switch (field.kind) {
    case 'text':
      return {
        type: 'string',
        checks: planStringChecks(field),
        letterCase: letterCaseOf(field),
        required: requiredMessage(field, FORM_REQUIRED_MESSAGE),
        trim: field.trim,
      }
    case 'textarea':
      return { type: 'string', checks: planStringChecks(field), required: requiredMessage(field, FORM_REQUIRED_MESSAGE), trim: field.trim }
    case 'richtext':
      return { type: 'string', checks: planStringChecks(field), required: requiredMessage(field, FORM_REQUIRED_MESSAGE), trim: true }
    case 'password':
      return field.backendPolicy
        ? { type: 'passwordPolicy', required: field.required }
        : { type: 'string', checks: planStringChecks(field), required: requiredMessage(field, 'Ingresa la contraseña.'), trim: false }
    case 'otp':
      return { type: 'string', checks: planOtpChecks(field), required: requiredMessage(field, 'Ingresa el código.'), trim: false }
    case 'number':
      return {
        type: 'number',
        integer: field.integer ? 'Ingresa un número entero.' : undefined,
        max: field.max === undefined ? undefined : { message: `El valor máximo es ${field.max}.`, value: field.max },
        min: field.min === undefined ? undefined : { message: `El valor mínimo es ${field.min}.`, value: field.min },
        nullable: !(field.required && field.defaultValue !== null),
        required: requiredMessage(field, 'Ingresa un número.'),
      }
    case 'slider':
      return {
        type: 'number',
        max: { message: `El valor máximo es ${field.max}.`, value: field.max },
        min: { message: `El valor mínimo es ${field.min}.`, value: field.min },
        nullable: false,
      }
    case 'checkbox':
      return { type: 'boolean', mustBeTrue: requiredMessage(field, 'Debes marcar esta casilla.') }
    case 'switch':
      return { type: 'boolean' }
    case 'select':
    case 'autocomplete':
    case 'radio':
      return {
        type: 'enum',
        // Con un valor por defecto la lista nunca queda vacía y el tipo no necesita `null`.
        nullable: !(field.required && field.defaultValue !== null),
        required: requiredMessage(field, 'Selecciona una opción.'),
        values: field.options.map(option => option.value),
      }
    case 'multiselect':
    case 'checkboxGroup':
      return {
        type: 'enumArray',
        ...planSelectionCount(field),
        required: requiredMessage(field, 'Selecciona al menos una opción.'),
        values: field.options.map(option => option.value),
      }
    case 'date':
      return {
        type: 'date',
        maxDate: dateLimit(field.maxDate, {
          date: formatted => `La fecha debe ser igual o anterior al ${formatted}.`,
          today: 'La fecha no puede ser posterior a hoy.',
        }),
        minDate: dateLimit(field.minDate, {
          date: formatted => `La fecha debe ser igual o posterior al ${formatted}.`,
          today: 'La fecha no puede ser anterior a hoy.',
        }),
        required: requiredMessage(field, 'Selecciona una fecha.'),
      }
    case 'dateRange':
      return {
        type: 'dateRange',
        maxDate: dateLimit(field.maxDate, {
          date: formatted => `El rango debe terminar el ${formatted} o antes.`,
          today: 'El rango debe terminar hoy o antes.',
        }),
        minDate: dateLimit(field.minDate, {
          date: formatted => `El rango debe empezar el ${formatted} o después.`,
          today: 'El rango debe empezar hoy o después.',
        }),
        required: requiredMessage(field, 'Selecciona un rango de fechas.'),
      }
    case 'time':
      return {
        type: 'time',
        maxTime: field.maxTime ? { message: `La hora debe ser igual o anterior a las ${field.maxTime}.`, value: field.maxTime } : undefined,
        minTime: field.minTime
          ? { message: `La hora debe ser igual o posterior a las ${field.minTime}.`, value: field.minTime }
          : undefined,
        required: requiredMessage(field, 'Ingresa una hora.'),
      }
    case 'file':
      return {
        type: 'files',
        accept: [...field.accept],
        maxFiles: {
          message: field.maxFiles === 1 ? 'Solo se permite 1 archivo.' : `Solo se permiten ${field.maxFiles} archivos.`,
          value: field.maxFiles,
        },
        maxSizeBytes: field.maxSizeMb * 1024 * 1024,
        required: requiredMessage(field, 'Adjunta al menos un archivo.'),
      }
  }
}

function getValueShape(field: FieldSpec): ValueShape {
  switch (field.kind) {
    case 'text':
    case 'textarea':
    case 'richtext':
    case 'password':
    case 'otp':
      return 'string'
    case 'checkbox':
    case 'switch':
      return 'boolean'
    case 'file':
    case 'multiselect':
    case 'checkboxGroup':
      return 'array'
    default:
      return 'nullable'
  }
}

function getComparisonValueType(field: FieldSpec) {
  const category = getComparisonCategory(field.kind)
  return category === 'string' ? 'value' : category
}

export function planCondition(when: ConditionSpec, fields: FieldSpec[]): PlannedCondition | null {
  const source = fields.find(field => field.name === when.field)
  return source ? { ...when, shape: getValueShape(source) } : null
}

function planConditionalRequirements(fields: FieldSpec[]): RulePlan[] {
  return fields.flatMap((field): RulePlan[] => {
    const message = field.condition && field.required ? requiredMessageOf(planBaseField(field)) : undefined
    const when = field.condition ? planCondition(field.condition.when, fields) : null
    return message && when ? [{ kind: 'requiredWhen', field: field.name, fieldShape: getValueShape(field), message, when }] : []
  })
}

export function planRules(spec: Pick<FormSpec, 'items' | 'rules'>): RulePlan[] {
  const fields = getFields(spec)
  const fieldsByName = new Map(fields.map(field => [field.name, field]))

  const rules = spec.rules.flatMap((rule): RulePlan[] => {
    if (rule.kind === 'compare') {
      const left = fieldsByName.get(rule.left)

      if (!left || !fieldsByName.has(rule.right)) {
        return []
      }

      return [
        {
          kind: 'compare',
          left: rule.left,
          message: rule.message,
          operator: rule.operator,
          path: rule.right,
          right: rule.right,
          valueType: getComparisonValueType(left),
        },
      ]
    }

    const target = fieldsByName.get(rule.field)
    const when = planCondition(rule.when, fields)

    if (!target || !when) {
      return []
    }

    return [{ kind: 'requiredWhen', field: rule.field, fieldShape: getValueShape(target), message: rule.message, when }]
  })

  return [...rules, ...planConditionalRequirements(fields)]
}

export function getDefaultValue(field: FieldSpec): unknown {
  switch (field.kind) {
    case 'password':
    case 'otp':
      return ''
    case 'date':
    case 'dateRange':
    case 'time':
      return null
    case 'file':
      return []
    case 'multiselect':
    case 'checkboxGroup':
      return [...field.defaultValue]
    default:
      return field.defaultValue
  }
}
