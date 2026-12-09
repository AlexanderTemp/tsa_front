import { readdirSync } from 'node:fs'
import path from 'node:path'
import { type ZodType, z } from 'zod'
import { type FormContractName, isFormEndpoint } from '../../src/dev/form-builder/core/file-plan'
import {
  compareWithTarget,
  type FormCompatibility,
  formRecordValues,
  type TargetCompatibility,
  type TargetSchema,
} from '../../src/dev/form-builder/core/form-compatibility'
import { type FormSpec, getFields } from '../../src/dev/form-builder/core/form-spec'
import { getFormNames } from '../../src/dev/form-builder/core/naming'
import { listFormActions, listFormSpecs, readCrudResourcesOfForm, readFormSpec } from './form-builder-files'
import {
  bodyTargetSchema,
  crudBodyFields,
  crudFormCompatibility,
  listNbaseBodyEndpoints,
  readNbaseBodies,
  toFieldLabel,
} from './nbase-endpoints'
import { toFormField } from './nbase-form-fields'

export type ModuleLoader = (relativePath: string) => Promise<Record<string, unknown>>

type JsonSchemaContext = { jsonSchema: Record<string, unknown>; zodSchema: unknown }

function markCustom({ jsonSchema, zodSchema }: JsonSchemaContext) {
  if ((zodSchema as { _zod?: { def?: { type?: string } } })._zod?.def?.type === 'custom') jsonSchema['x-custom'] = true
}

const isContract = (value: unknown): value is { inputSchema?: ZodType; name: string } =>
  typeof value === 'object' && value !== null && typeof (value as { name?: unknown }).name === 'string'

async function readInputSchemas(repositoryRoot: string, load: ModuleLoader) {
  const schemas = new Map<string, ZodType>()
  const files = readdirSync(path.join(repositoryRoot, 'shared/contracts')).filter(file => file.endsWith('.contracts.ts'))

  for (const file of files) {
    const module = await load(`shared/contracts/${file}`)
    for (const group of Object.values(module)) {
      if (typeof group !== 'object' || group === null) continue
      for (const contract of Object.values(group)) {
        if (isContract(contract) && contract.inputSchema) schemas.set(contract.name, contract.inputSchema)
      }
    }
  }

  return schemas
}

function compareWithInput(values: ReturnType<typeof formRecordValues>, schema: ZodType | undefined): TargetCompatibility {
  if (!schema) return { notes: ['No se pudo leer la entrada de la action.'], status: 'warning' }

  try {
    const jsonSchema = z.toJSONSchema(schema, { io: 'input', override: markCustom, unrepresentable: 'any' })
    return compareWithTarget(values, jsonSchema as TargetSchema, 'action')
  } catch {
    return { notes: ['La entrada de la action no se puede comparar; bun run check:types confirma si coincide.'], status: 'warning' }
  }
}

function crudCompatibility(repositoryRoot: string, spec: FormSpec) {
  return readCrudResourcesOfForm(repositoryRoot, spec).map(resource => ({
    path: resource.path,
    result: crudFormCompatibility({ fields: getFields(spec), name: spec.name }, resource),
  }))
}

export async function formTargetCompatibility(repositoryRoot: string, spec: FormSpec, load: ModuleLoader): Promise<FormCompatibility> {
  const values = formRecordValues(spec)
  const { schemaName } = getFormNames(spec)
  const actions = listFormActions(repositoryRoot).filter(action => action.feature === spec.feature)
  const schemas = actions.some(action => action.inputSchema !== schemaName) ? await readInputSchemas(repositoryRoot, load) : new Map()
  const bodies = readNbaseBodies(repositoryRoot)

  return {
    actions: Object.fromEntries(
      actions.map(action => [
        action.name,
        action.inputSchema === schemaName
          ? { notes: [], status: 'compatible' as const }
          : compareWithInput(values, schemas.get(action.name)),
      ])
    ),
    crud: crudCompatibility(repositoryRoot, spec),
    endpoints: Object.fromEntries(
      listNbaseBodyEndpoints(repositoryRoot)
        .filter(isFormEndpoint)
        .flatMap(endpoint => {
          const body = bodies.get(endpoint.key)
          return body ? [[endpoint.key, compareWithTarget(values, bodyTargetSchema(body), 'endpoint')]] : []
        })
    ),
  }
}

/** Campos del cuerpo de los destinos del formulario: el endpoint al que envía y los CRUD cuyo servicio usa su schema. */
export function formContractNames(repositoryRoot: string, form: { endpoint?: string; feature: string; name: string }): FormContractName[] {
  const endpointFields = form.endpoint ? (readNbaseBodies(repositoryRoot).get(form.endpoint)?.fields ?? []) : []
  const crudFields = readCrudResourcesOfForm(repositoryRoot, form).flatMap(resource => [
    ...crudBodyFields(resource.createBody),
    ...crudBodyFields(resource.updateBody),
  ])
  const names = new Map<string, FormContractName>()

  for (const field of [...endpointFields, ...crudFields]) {
    const known = names.get(field.name)
    const required = Boolean(known?.required) || field.required
    const formField = known ? known.field : toFormField(field)
    names.set(field.name, {
      field: formField && { ...formField, required },
      label: known?.label ?? toFieldLabel(field.name, field.schema),
      name: field.name,
      required,
    })
  }

  return [...names.values()]
}

export type FormContractReport = { feature: string; name: string; targets: Array<{ label: string; result: TargetCompatibility }> }

/**
 * Formularios que no coinciden con el contrato guardado: los que envían a un endpoint y los que usa un CRUD. Las actions
 * existentes no se revisan; su entrada se valida con su propio schema.
 */
export function formContractReport(repositoryRoot: string): FormContractReport[] {
  const bodies = readNbaseBodies(repositoryRoot)

  return listFormSpecs(repositoryRoot).flatMap(({ feature, name }) => {
    let spec: FormSpec
    try {
      spec = readFormSpec(repositoryRoot, feature, name)
    } catch {
      return []
    }

    const endpoint = spec.action.enabled && spec.action.source === 'endpoint' ? spec.action.endpoint : undefined
    const body = endpoint ? bodies.get(endpoint) : undefined
    const targets = [
      ...(endpoint && body
        ? [{ label: endpoint, result: compareWithTarget(formRecordValues(spec), bodyTargetSchema(body), 'endpoint') }]
        : []),
      ...crudCompatibility(repositoryRoot, spec).map(({ path, result }) => ({ label: `CRUD ${path}`, result })),
    ].filter(target => target.result.status !== 'compatible')

    return targets.length > 0 ? [{ feature, name, targets }] : []
  })
}
