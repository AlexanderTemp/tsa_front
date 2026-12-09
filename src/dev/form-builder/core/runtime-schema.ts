import { getLocalTimeZone, today } from '@internationalized/date'
import { z } from 'zod'
import { dateRangeValueSchema, dateValueSchema, timeValueSchema, toIsoDate, toIsoTime } from '../../../../shared/schemas/core/date.schema'
import { optionalPasswordField, passwordField } from '../../../../shared/schemas/core/fields'
import { createFileSchema } from '../../../../shared/schemas/core/file.schema'
import { whenFieldsValid } from '../../../../shared/schemas/core/form-rules'
import { parameterCodeSchema } from '../../../../shared/schemas/core/parameter-options.schema'
import {
  isValidAlphanumeric,
  isValidAscii,
  isValidBoliviaMobile,
  isValidCreditCard,
  isValidDataUri,
  isValidDate,
  isValidDigits,
  isValidEmail,
  isValidHttpUrl,
  isValidSha256,
  isValidStrongPassword,
  isValidUlid,
  isValidUuid,
} from '../../../../shared/schemas/core/string-formats'
import { type FormSpec, getFields } from './form-spec'
import type { StringFormatValidator } from './text-formats'
import { type FieldPlan, getDefaultValue, planField, planRules, type RulePlan, type ValueShape } from './validation-plan'

type Values = Record<string, unknown>
type DateParts = Parameters<typeof toIsoDate>[0]
type DateRange = { end: DateParts; start: DateParts }
type TimeParts = Parameters<typeof toIsoTime>[0]

const stringFormatValidators: Record<StringFormatValidator, (value: string) => boolean> = {
  isValidAlphanumeric,
  isValidAscii,
  isValidBoliviaMobile,
  isValidCreditCard,
  isValidDataUri,
  isValidDate,
  isValidDigits,
  isValidEmail,
  isValidHttpUrl,
  isValidSha256,
  isValidStrongPassword,
  isValidUlid,
  isValidUuid,
}

const dateLimitValue = (value: string) => (value === 'today' ? toIsoDate(today(getLocalTimeZone())) : value)

function buildScreenValue(plan: Extract<FieldPlan, { type: 'screenValue' | 'screenValues' }>): z.ZodType<string> {
  if (plan.format === 'parameterCode') {
    const base = plan.maxLength ? parameterCodeSchema.max(plan.maxLength.value, plan.maxLength.message) : parameterCodeSchema
    return base
  }
  return plan.format === 'uuid'
    ? z.uuid({ error: 'Selecciona una opción válida.' })
    : z.string().max(plan.maxLength.value, plan.maxLength.message)
}

function buildStringSchema(plan: Extract<FieldPlan, { type: 'string' }>) {
  let schema = plan.trim ? z.string().trim() : z.string()
  if (plan.letterCase === 'upper') schema = schema.toUpperCase()
  if (plan.letterCase === 'lower') schema = schema.toLowerCase()

  if (plan.required) {
    schema = schema.min(1, plan.required)
  }

  for (const check of plan.checks) {
    if (check.kind === 'maxLength') {
      schema = schema.max(check.value, check.message)
    } else if (plan.required) {
      schema =
        check.kind === 'minLength'
          ? schema.min(check.value, check.message)
          : schema.refine(value => validStringCheck(check, value), check.message)
    }
  }

  const optionalChecks = plan.required ? [] : plan.checks.filter(check => check.kind !== 'maxLength')

  if (optionalChecks.length === 0) {
    return schema
  }

  return optionalChecks.reduce<z.ZodType<string>>((current, check) => {
    if (check.kind === 'minLength') {
      return current.refine(value => value === '' || value.length >= check.value, check.message)
    }

    return current.refine(value => value === '' || validStringCheck(check, value), check.message)
  }, schema)
}

function validStringCheck(check: Extract<FieldPlan, { type: 'string' }>['checks'][number], value: string) {
  if (check.kind === 'format') return stringFormatValidators[check.validator](value)
  if (check.kind === 'pattern') return new RegExp(check.source).test(value)
  return false
}

function buildFieldSchema(plan: FieldPlan): z.ZodType {
  switch (plan.type) {
    case 'string':
      return buildStringSchema(plan)
    case 'passwordPolicy':
      return plan.required ? passwordField : optionalPasswordField
    case 'screenValue': {
      const base = buildScreenValue(plan)
      const required = plan.required
      if (!plan.nullable) return base
      return required ? base.nullable().refine(value => value !== null, required) : base.nullable()
    }
    case 'screenValues': {
      let schema = z.array(buildScreenValue(plan))
      const { max, min, required } = plan
      if (required) schema = schema.min(1, required)
      if (max) schema = schema.max(max.value, max.message)
      if (!min) return schema
      return required
        ? schema.min(min.value, min.message)
        : schema.refine(value => value.length === 0 || value.length >= min.value, min.message)
    }
    case 'number': {
      let base = !plan.nullable && plan.required ? z.number({ error: plan.required }) : z.number()
      if (plan.integer) base = base.int(plan.integer)
      if (plan.min) base = base.min(plan.min.value, plan.min.message)
      if (plan.max) base = base.max(plan.max.value, plan.max.message)
      if (!plan.nullable) return base
      const required = plan.required
      return required ? base.nullable().refine(value => value !== null, required) : base.nullable()
    }
    case 'boolean': {
      const mustBeTrue = plan.mustBeTrue
      return mustBeTrue ? z.boolean().refine(value => value, mustBeTrue) : z.boolean()
    }
    case 'enum': {
      const base = z.enum(plan.values as [string, ...string[]], { error: plan.required ?? 'Selecciona una opción válida.' })
      const required = plan.required
      if (!plan.nullable) return base
      return required ? base.nullable().refine(value => value !== null, required) : base.nullable()
    }
    case 'enumArray': {
      let schema = z.array(z.enum(plan.values as [string, ...string[]], { error: 'Selecciona una opción válida.' }))
      const { max, min, required } = plan
      if (required) schema = schema.min(1, required)
      if (max) schema = schema.max(max.value, max.message)
      if (!min) return schema
      return required
        ? schema.min(min.value, min.message)
        : schema.refine(value => value.length === 0 || value.length >= min.value, min.message)
    }
    case 'date': {
      let schema: z.ZodType<DateParts | null> = dateValueSchema.nullable()
      const { maxDate, minDate, required } = plan
      if (required) schema = schema.refine(value => value !== null, required)
      if (minDate) schema = schema.refine(value => value === null || toIsoDate(value) >= dateLimitValue(minDate.value), minDate.message)
      if (maxDate) schema = schema.refine(value => value === null || toIsoDate(value) <= dateLimitValue(maxDate.value), maxDate.message)
      return schema
    }
    case 'dateRange': {
      let schema: z.ZodType<DateRange | null> = dateRangeValueSchema.nullable()
      const { maxDate, minDate, required } = plan
      if (required) schema = schema.refine(value => value !== null, required)
      if (minDate)
        schema = schema.refine(value => value === null || toIsoDate(value.start) >= dateLimitValue(minDate.value), minDate.message)
      if (maxDate) schema = schema.refine(value => value === null || toIsoDate(value.end) <= dateLimitValue(maxDate.value), maxDate.message)
      return schema
    }
    case 'time': {
      let schema: z.ZodType<TimeParts | null> = timeValueSchema.nullable()
      const { maxTime, minTime, required } = plan
      if (required) schema = schema.refine(value => value !== null, required)
      if (minTime) schema = schema.refine(value => value === null || toIsoTime(value) >= minTime.value, minTime.message)
      if (maxTime) schema = schema.refine(value => value === null || toIsoTime(value) <= maxTime.value, maxTime.message)
      return schema
    }
    case 'files': {
      let schema = z
        .array(createFileSchema({ accept: plan.accept, maxSize: plan.maxSizeBytes }))
        .max(plan.maxFiles.value, plan.maxFiles.message)
      if (plan.required) schema = schema.min(1, plan.required)
      return schema
    }
  }
}

function isEmptyValue(value: unknown, shape: ValueShape) {
  switch (shape) {
    case 'string':
      return typeof value !== 'string' || value === ''
    case 'boolean':
      return value !== true
    case 'array':
      return !Array.isArray(value) || value.length === 0
    case 'nullable':
      return value === null || value === undefined
  }
}

function compareValues(left: unknown, right: unknown, plan: Extract<RulePlan, { kind: 'compare' }>) {
  if (plan.valueType === 'value') {
    return plan.operator === 'notEquals' ? left !== right : left === right
  }

  if (left === null || right === null) {
    return true
  }

  const [a, b] =
    plan.valueType === 'date'
      ? [toIsoDate(left as DateParts), toIsoDate(right as DateParts)]
      : plan.valueType === 'time'
        ? [toIsoTime(left as TimeParts), toIsoTime(right as TimeParts)]
        : [left as number, right as number]

  switch (plan.operator) {
    case 'equals':
      return a === b
    case 'notEquals':
      return a !== b
    case 'lt':
      return a < b
    case 'lte':
      return a <= b
    case 'gt':
      return a > b
    case 'gte':
      return a >= b
  }
}

export function isConditionMet(values: Values, when: Extract<RulePlan, { kind: 'requiredWhen' }>['when']) {
  const value = values[when.field]

  switch (when.operator) {
    case 'isTrue':
      return value === true
    case 'isFalse':
      return value !== true
    case 'equals':
      return value === when.value
    case 'notEquals':
      return value !== when.value
    case 'filled':
      return !isEmptyValue(value, when.shape)
  }
}

function isMissing(values: Values, ...names: string[]) {
  return names.some(name => values[name] === undefined)
}

/** Schema Zod equivalente al que genera `emit-schema.ts`, para la vista previa del editor. */
export function buildRuntimeSchema(spec: Pick<FormSpec, 'items' | 'rules'>) {
  const shape = Object.fromEntries(
    getFields(spec).map(field => {
      const schema = buildFieldSchema(planField(field))
      return [field.name, field.screenControl ? schema.optional() : schema]
    })
  )

  // El shape se arma en tiempo de ejecución, así que el tipo de entrada se fija al de los valores del formulario.
  const baseSchema = z.object(shape) as unknown as z.ZodType<Values, Values>

  return planRules(spec).reduce<z.ZodType<Values, Values>>((schema, rule) => {
    if (rule.kind === 'compare') {
      return schema.refine(
        values => isMissing(values, rule.left, rule.right) || compareValues(values[rule.left], values[rule.right], rule),
        {
          message: rule.message,
          path: [rule.path],
          when: whenFieldsValid(rule.left, rule.right),
        }
      )
    }

    return schema.refine(
      values =>
        isMissing(values, rule.field, rule.when.field) ||
        !isConditionMet(values, rule.when) ||
        !isEmptyValue(values[rule.field], rule.fieldShape),
      {
        message: rule.message,
        path: [rule.field],
        when: whenFieldsValid(rule.field, rule.when.field),
      }
    )
  }, baseSchema)
}

export function buildDefaultValues(spec: Pick<FormSpec, 'items'>): Values {
  return Object.fromEntries(getFields(spec).map(field => [field.name, getDefaultValue(field)]))
}
