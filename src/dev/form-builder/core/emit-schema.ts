import { type FormSpec, getFields } from './form-spec'
import { getFormNames } from './naming'
import { regexLiteral, stringLiteral } from './source-literals'
import {
  type FieldPlan,
  getDefaultValue,
  type PlannedCondition,
  planField,
  planRules,
  type RulePlan,
  type ValueShape,
} from './validation-plan'

// Debe aplicar exactamente las mismas reglas que runtime-schema.ts; las pruebas comparan ambos.
// `(value): boolean` evita que TypeScript infiera un predicado de tipo: Zod estrecharía la salida y el
// schema dejaría de tener la misma entrada y salida, que es lo que exige AppForm.

const values = (name: string) => `values.${name}`

const letterCaseMethods = { lower: '.toLowerCase()', upper: '.toUpperCase()' } as const

function emitStringCheck(check: Extract<FieldPlan, { type: 'string' }>['checks'][number]) {
  if (check.kind === 'format') return `${check.validator}(value)`
  if (check.kind === 'pattern') return `${regexLiteral(check.source)}.test(value)`
  throw new Error(`Validación de texto no soportada: ${check.kind}`)
}

function emitDateLimit(value: string) {
  return value === 'today' ? 'toIsoDate(today(getLocalTimeZone()))' : stringLiteral(value)
}

function emitScreenValue(plan: Extract<FieldPlan, { type: 'screenValue' | 'screenValues' }>) {
  if (plan.format === 'parameterCode') {
    const base = plan.maxLength
      ? `parameterCodeSchema.max(${plan.maxLength.value}, ${stringLiteral(plan.maxLength.message)})`
      : 'parameterCodeSchema'
    return base
  }
  return plan.format === 'uuid'
    ? `z.uuid({ error: ${stringLiteral('Selecciona una opción válida.')} })`
    : `z.string().max(${plan.maxLength.value}, ${stringLiteral(plan.maxLength.message)})`
}

function emitStringSchema(plan: Extract<FieldPlan, { type: 'string' }>) {
  let source = `${plan.trim ? 'z.string().trim()' : 'z.string()'}${plan.letterCase ? letterCaseMethods[plan.letterCase] : ''}`

  if (plan.required) {
    source += `.min(1, ${stringLiteral(plan.required)})`
  }

  for (const check of plan.checks) {
    if (check.kind === 'maxLength') {
      source += `.max(${check.value}, ${stringLiteral(check.message)})`
    } else if (plan.required) {
      source +=
        check.kind === 'minLength'
          ? `.min(${check.value}, ${stringLiteral(check.message)})`
          : `.refine(value => ${emitStringCheck(check)}, ${stringLiteral(check.message)})`
    }
  }

  if (plan.required) {
    return source
  }

  for (const check of plan.checks) {
    if (check.kind === 'minLength') {
      source += `.refine(value => value === '' || value.length >= ${check.value}, ${stringLiteral(check.message)})`
    } else if (check.kind !== 'maxLength') {
      source += `.refine(value => value === '' || ${emitStringCheck(check)}, ${stringLiteral(check.message)})`
    }
  }

  return source
}

function emitFieldSchema(plan: FieldPlan) {
  switch (plan.type) {
    case 'string':
      return emitStringSchema(plan)
    case 'passwordPolicy':
      return plan.required ? 'passwordField' : 'optionalPasswordField'
    case 'screenValue': {
      const base = emitScreenValue(plan)
      if (!plan.nullable) return base
      const source = `${base}.nullable()`
      return plan.required ? `${source}.refine((value): boolean => value !== null, ${stringLiteral(plan.required)})` : source
    }
    case 'screenValues': {
      let source = `z.array(${emitScreenValue(plan)})`
      if (plan.required) source += `.min(1, ${stringLiteral(plan.required)})`
      if (plan.max) source += `.max(${plan.max.value}, ${stringLiteral(plan.max.message)})`
      if (plan.min) {
        source += plan.required
          ? `.min(${plan.min.value}, ${stringLiteral(plan.min.message)})`
          : `.refine(value => value.length === 0 || value.length >= ${plan.min.value}, ${stringLiteral(plan.min.message)})`
      }
      return source
    }
    case 'number': {
      let source = !plan.nullable && plan.required ? `z.number({ error: ${stringLiteral(plan.required)} })` : 'z.number()'
      if (plan.integer) source += `.int(${stringLiteral(plan.integer)})`
      if (plan.min) source += `.min(${plan.min.value}, ${stringLiteral(plan.min.message)})`
      if (plan.max) source += `.max(${plan.max.value}, ${stringLiteral(plan.max.message)})`
      if (!plan.nullable) return source
      source += '.nullable()'
      if (plan.required) source += `.refine((value): boolean => value !== null, ${stringLiteral(plan.required)})`
      return source
    }
    case 'boolean':
      return plan.mustBeTrue ? `z.boolean().refine(value => value, ${stringLiteral(plan.mustBeTrue)})` : 'z.boolean()'
    case 'enum': {
      const valuesList = `[${plan.values.map(stringLiteral).join(', ')}]`
      let source = `z.enum(${valuesList}, { error: ${stringLiteral(plan.required ?? 'Selecciona una opción válida.')} })`
      if (!plan.nullable) return source
      source += '.nullable()'
      if (plan.required) source += `.refine((value): boolean => value !== null, ${stringLiteral(plan.required)})`
      return source
    }
    case 'enumArray': {
      const valuesList = `[${plan.values.map(stringLiteral).join(', ')}]`
      let source = `z.array(z.enum(${valuesList}, { error: ${stringLiteral('Selecciona una opción válida.')} }))`
      if (plan.required) source += `.min(1, ${stringLiteral(plan.required)})`
      if (plan.max) source += `.max(${plan.max.value}, ${stringLiteral(plan.max.message)})`
      if (plan.min) {
        source += plan.required
          ? `.min(${plan.min.value}, ${stringLiteral(plan.min.message)})`
          : `.refine(value => value.length === 0 || value.length >= ${plan.min.value}, ${stringLiteral(plan.min.message)})`
      }
      return source
    }
    case 'date': {
      let source = 'dateValueSchema.nullable()'
      if (plan.required) source += `.refine((value): boolean => value !== null, ${stringLiteral(plan.required)})`
      if (plan.minDate) {
        source += `.refine(value => value === null || toIsoDate(value) >= ${emitDateLimit(plan.minDate.value)}, ${stringLiteral(plan.minDate.message)})`
      }
      if (plan.maxDate) {
        source += `.refine(value => value === null || toIsoDate(value) <= ${emitDateLimit(plan.maxDate.value)}, ${stringLiteral(plan.maxDate.message)})`
      }
      return source
    }
    case 'dateRange': {
      let source = 'dateRangeValueSchema.nullable()'
      if (plan.required) source += `.refine((value): boolean => value !== null, ${stringLiteral(plan.required)})`
      if (plan.minDate) {
        source += `.refine(value => value === null || toIsoDate(value.start) >= ${emitDateLimit(plan.minDate.value)}, ${stringLiteral(plan.minDate.message)})`
      }
      if (plan.maxDate) {
        source += `.refine(value => value === null || toIsoDate(value.end) <= ${emitDateLimit(plan.maxDate.value)}, ${stringLiteral(plan.maxDate.message)})`
      }
      return source
    }
    case 'time': {
      let source = 'timeValueSchema.nullable()'
      if (plan.required) source += `.refine((value): boolean => value !== null, ${stringLiteral(plan.required)})`
      if (plan.minTime) {
        source += `.refine(value => value === null || toIsoTime(value) >= ${stringLiteral(plan.minTime.value)}, ${stringLiteral(plan.minTime.message)})`
      }
      if (plan.maxTime) {
        source += `.refine(value => value === null || toIsoTime(value) <= ${stringLiteral(plan.maxTime.value)}, ${stringLiteral(plan.maxTime.message)})`
      }
      return source
    }
    case 'files': {
      const accept = `[${plan.accept.map(stringLiteral).join(', ')}]`
      let source = `z.array(createFileSchema({ accept: ${accept}, maxSize: ${plan.maxSizeBytes / 1024 / 1024} * 1024 * 1024 })).max(${plan.maxFiles.value}, ${stringLiteral(plan.maxFiles.message)})`
      if (plan.required) source += `.min(1, ${stringLiteral(plan.required)})`
      return source
    }
  }
}

const comparisonOperators = { equals: '===', gt: '>', gte: '>=', lt: '<', lte: '<=', notEquals: '!==' } as const

function emitFilled(name: string, shape: ValueShape) {
  switch (shape) {
    case 'string':
      return `${values(name)} !== ''`
    case 'boolean':
      return `${values(name)} === true`
    case 'array':
      return `${values(name)}.length > 0`
    case 'nullable':
      return `${values(name)} !== null`
  }
}

function emitEmpty(name: string, shape: ValueShape) {
  switch (shape) {
    case 'string':
      return `${values(name)} === ''`
    case 'boolean':
      return `${values(name)} !== true`
    case 'array':
      return `${values(name)}.length === 0`
    case 'nullable':
      return `${values(name)} === null`
  }
}

/** Condición de un campo como expresión sobre `values`, para el `when` de `FormWhen`. */
export function emitConditionMet(when: PlannedCondition) {
  const field = values(when.field)

  switch (when.operator) {
    case 'isTrue':
      return `${field} === true`
    case 'isFalse':
      return `${field} !== true`
    case 'equals':
      return `${field} === ${stringLiteral(when.value ?? '')}`
    case 'notEquals':
      return `${field} !== ${stringLiteral(when.value ?? '')}`
    case 'filled':
      return emitFilled(when.field, when.shape)
  }
}

function emitConditionNotMet(when: PlannedCondition) {
  const field = values(when.field)

  switch (when.operator) {
    case 'isTrue':
      return `${field} !== true`
    case 'isFalse':
      return `${field} === true`
    case 'equals':
      return `${field} !== ${stringLiteral(when.value ?? '')}`
    case 'notEquals':
      return `${field} === ${stringLiteral(when.value ?? '')}`
    case 'filled':
      return emitEmpty(when.field, when.shape)
  }
}

function emitMissing(names: string[], optionalFields: ReadonlySet<string>) {
  return names
    .filter(name => optionalFields.has(name))
    .map(name => `${values(name)} === undefined || `)
    .join('')
}

function emitRule(rule: RulePlan, optionalFields: ReadonlySet<string>) {
  if (rule.kind === 'compare') {
    const operator = comparisonOperators[rule.operator]
    const left = values(rule.left)
    const right = values(rule.right)
    const converter = rule.valueType === 'date' ? 'toIsoDate' : rule.valueType === 'time' ? 'toIsoTime' : null
    const condition =
      rule.valueType === 'value'
        ? `${left} ${operator} ${right}`
        : converter
          ? `${left} === null || ${right} === null || ${converter}(${left}) ${operator} ${converter}(${right})`
          : `${left} === null || ${right} === null || ${left} ${operator} ${right}`

    return `.refine(values => ${emitMissing([rule.left, rule.right], optionalFields)}${condition}, {
    message: ${stringLiteral(rule.message)},
    path: [${stringLiteral(rule.path)}],
    when: whenFieldsValid(${stringLiteral(rule.left)}, ${stringLiteral(rule.right)}),
  })`
  }

  return `.refine(values => ${emitMissing([rule.field, rule.when.field], optionalFields)}${emitConditionNotMet(rule.when)} || ${emitFilled(rule.field, rule.fieldShape)}, {
    message: ${stringLiteral(rule.message)},
    path: [${stringLiteral(rule.field)}],
    when: whenFieldsValid(${stringLiteral(rule.field)}, ${stringLiteral(rule.when.field)}),
  })`
}

function emitDefaultValue(value: unknown) {
  return value === null ? 'null' : JSON.stringify(value)
}

export function generatedFileNotice(spec: Pick<FormSpec, 'action' | 'feature' | 'name'>) {
  const { paths } = getFormNames(spec)
  return `// Generado por el editor de formularios a partir de ${paths.spec}.
// Para modificarlo, editar el spec y regenerar; las ediciones manuales se sobrescriben.`
}

type RecordConversion = { kind: 'date' | 'dateRange' | 'time'; name: string; optional: boolean }

function toRecordValue({ kind, name, optional }: RecordConversion) {
  const value = `values.${name}`
  const missing = optional ? `${value} === undefined ? undefined : ` : ''
  if (kind === 'date') return `${missing}${value} ? toIsoDate(${value}) : null`
  if (kind === 'time') return `${missing}${value} ? toIsoTime(${value}) : null`
  return `${missing}${value} ? { end: toIsoDate(${value}.end), start: toIsoDate(${value}.start) } : null`
}

function toFormValue({ kind, name }: RecordConversion) {
  const value = `record.${name}`
  if (kind === 'date') return `${value} ? parseDate(${value}.slice(0, 10)) : null`
  if (kind === 'time') return `${value} ? parseTime(${value}) : null`
  return `${value} ? { end: parseDate(${value}.end.slice(0, 10)), start: parseDate(${value}.start.slice(0, 10)) } : null`
}

function emitRecordHelpers(spec: FormSpec) {
  const names = getFormNames(spec)
  const fields = getFields(spec)
  const conversions = fields.flatMap((field): RecordConversion[] =>
    field.kind === 'date' || field.kind === 'dateRange' || field.kind === 'time'
      ? [{ kind: field.kind, name: field.name, optional: field.screenControl === true }]
      : []
  )
  const fileNames = fields.filter(field => field.kind === 'file').map(field => field.name)
  const omitted = [...conversions.map(conversion => conversion.name), ...fileNames]
  const recordTypes: Record<RecordConversion['kind'], string> = {
    date: 'string | null',
    dateRange: '{ end: string; start: string } | null',
    time: 'string | null',
  }
  const recordOverrides = conversions
    .map(conversion => `  ${conversion.name}${conversion.optional ? '?' : ''}: ${recordTypes[conversion.kind]}`)
    .join('\n')
  const recordType =
    omitted.length === 0
      ? names.inputTypeName
      : `Omit<${names.inputTypeName}, ${omitted.map(stringLiteral).join(' | ')}>${conversions.length > 0 ? ` & {\n${recordOverrides}\n}` : ''}`
  const payloadSource = fileNames.length > 0 ? 'rest' : 'values'
  const payloadPrelude =
    fileNames.length > 0 ? `  const { ${fileNames.map(name => `${name}: _${name}`).join(', ')}, ...rest } = values\n` : ''
  const payloadEntries = conversions.map(conversion => `    ${conversion.name}: ${toRecordValue(conversion)},`).join('\n')
  const valueEntries = [
    ...conversions.map(conversion => `    ${conversion.name}: ${toFormValue(conversion)},`),
    ...fileNames.map(name => `    ${name}: [],`),
  ].join('\n')

  return `
/**
 * Representación JSON del formulario para el backend.
 * @public
 */
export type ${names.recordTypeName} = ${recordType}

/**
 * Convierte un registro del backend en valores del formulario.
 * @public
 */
export function ${names.valuesFunctionName}(record: Partial<${names.recordTypeName}>): ${names.inputTypeName} {
  return {
    ...${names.defaultsName},
    ...record,${valueEntries ? `\n${valueEntries}` : ''}
  }
}

/**
 * Convierte los valores del formulario en un registro para el backend.
 * @public
 */
export function ${names.payloadFunctionName}(values: ${names.inputTypeName}): ${names.recordTypeName} {
${payloadPrelude}  return ${conversions.length > 0 ? `{\n    ...${payloadSource},\n${payloadEntries}\n  }` : payloadSource}
}
`
}

export function emitSchemaFile(spec: FormSpec) {
  const names = getFormNames(spec)
  const fields = getFields(spec)
  const plans = fields.map(field => ({ field, plan: planField(field) }))
  const rules = planRules(spec)
  const fieldKinds = new Set(fields.map(field => field.kind))
  const imports = ["import { z } from 'zod'"]
  const usesToday = plans.some(
    ({ plan }) =>
      (plan.type === 'date' || plan.type === 'dateRange') && (plan.minDate?.value === 'today' || plan.maxDate?.value === 'today')
  )
  const parsers = [
    usesToday && 'getLocalTimeZone',
    (fieldKinds.has('date') || fieldKinds.has('dateRange')) && 'parseDate',
    fieldKinds.has('time') && 'parseTime',
    usesToday && 'today',
  ].filter(Boolean)

  if (parsers.length > 0) {
    imports.unshift(`import { ${parsers.join(', ')} } from '@internationalized/date'`)
  }

  const dateImports = [
    plans.some(({ plan }) => plan.type === 'date') && 'dateValueSchema',
    plans.some(({ plan }) => plan.type === 'dateRange') && 'dateRangeValueSchema',
    plans.some(({ plan }) => plan.type === 'time') && 'timeValueSchema',
    plans.some(({ plan }) => plan.type === 'date' || plan.type === 'dateRange') && 'toIsoDate',
    plans.some(({ plan }) => plan.type === 'time') && 'toIsoTime',
  ].filter(Boolean)

  if (dateImports.length > 0) {
    imports.push(`import { ${dateImports.sort().join(', ')} } from '../core/date.schema'`)
  }

  const stringFormats = [
    ...new Set(
      plans
        .flatMap(({ plan }) => (plan.type === 'string' ? plan.checks : []))
        .flatMap(check => (check.kind === 'format' ? [check.validator] : []))
    ),
  ].sort()

  if (stringFormats.length > 0) {
    imports.push(`import { ${stringFormats.join(', ')} } from '../core/string-formats'`)
  }

  const passwordFields = [
    plans.some(({ plan }) => plan.type === 'passwordPolicy' && !plan.required) && 'optionalPasswordField',
    plans.some(({ plan }) => plan.type === 'passwordPolicy' && plan.required) && 'passwordField',
  ].filter(Boolean)

  if (passwordFields.length > 0) {
    imports.push(`import { ${passwordFields.join(', ')} } from '../core/fields'`)
  }

  if (plans.some(({ plan }) => plan.type === 'files')) {
    imports.push("import { createFileSchema } from '../core/file.schema'")
  }

  if (plans.some(({ plan }) => (plan.type === 'screenValue' || plan.type === 'screenValues') && plan.format === 'parameterCode')) {
    imports.push("import { parameterCodeSchema } from '../core/parameter-options.schema'")
  }

  if (rules.length > 0) {
    imports.push("import { whenFieldsValid } from '../core/form-rules'")
  }

  const optionalFields = new Set(fields.filter(field => field.screenControl).map(field => field.name))
  const shape = plans
    .map(({ field, plan }) => `    ${field.name}: ${emitFieldSchema(plan)}${optionalFields.has(field.name) ? '.optional()' : ''},`)
    .join('\n')
  const ruleChain = rules.map(rule => `\n  ${emitRule(rule, optionalFields)}`).join('')
  const defaults = fields.map(field => `  ${field.name}: ${emitDefaultValue(getDefaultValue(field))},`).join('\n')

  return `${generatedFileNotice(spec)}

${imports.join('\n')}

export const ${names.schemaName} = z
  .object({
${shape}
  })${ruleChain}

export type ${names.inputTypeName} = z.infer<typeof ${names.schemaName}>

export const ${names.defaultsName}: ${names.inputTypeName} = {
${defaults}
}
${emitRecordHelpers(spec)}`
}
