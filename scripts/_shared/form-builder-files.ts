import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { emitComponentFile, type FormSubmitTarget } from '../../src/dev/form-builder/core/emit-component'
import { emitSchemaFile, generatedFileNotice } from '../../src/dev/form-builder/core/emit-schema'
import type {
  FormActionOption,
  FormDeletionPlan,
  FormFilePlan,
  FormSummary,
  PlannedFile,
  PlannedFileStatus,
} from '../../src/dev/form-builder/core/file-plan'
import { type FormSpec, formSpecSchema, getFields } from '../../src/dev/form-builder/core/form-spec'
import { getFormNames, normalizeFormName, toCamelCase, toKebabCase, toPascalCase } from '../../src/dev/form-builder/core/naming'
import { readActionContractDeclarations } from './action-contracts'
import { parseAppRoleKeys } from './app-roles'
import {
  appendActionToClientFile,
  appendActionToContractsFile,
  appendActionToServerFile,
  createClientActionFile,
  createContractsFile,
  createServerActionFile,
  type FormActionFileOptions,
  hasContractAction,
  removeActionFromClientFile,
  removeActionFromContractsFile,
  removeActionFromServerFile,
} from './form-action-files'
import { ensureUniqueActionName, planFormEndpointAction } from './generators/action'
import { GeneratorError } from './generators/errors'
import { createWorkspace, formatSource, hashContent, readIfExists } from './generators/workspace'
import { crudFormCompatibility, readCrudResourceOfService } from './nbase-endpoints'

/** Valida un spec recibido del editor o de un archivo; es la frontera de confianza de la generación. */
export function parseFormSpec(value: unknown): FormSpec {
  const result = formSpecSchema.safeParse(value)

  if (!result.success) {
    const details = result.error.issues
      .slice(0, 5)
      .map(issue => `${issue.path.join('.') || 'spec'}: ${issue.message}`)
      .join('; ')
    throw new GeneratorError(`El spec del formulario no es válido. ${details}`)
  }

  return result.data
}

export function listFeatures(repositoryRoot: string) {
  const featuresDirectory = path.join(repositoryRoot, 'src/features')

  return readdirSync(featuresDirectory, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && existsSync(path.join(featuresDirectory, entry.name, 'manifest.tsx')))
    .map(entry => entry.name)
    .sort()
}

export function listFormSpecs(repositoryRoot: string) {
  return listFeatures(repositoryRoot).flatMap(feature => {
    const formsDirectory = path.join(repositoryRoot, 'src/features', feature, 'forms')

    if (!existsSync(formsDirectory)) {
      return []
    }

    return readdirSync(formsDirectory)
      .filter(fileName => fileName.endsWith('.form.json'))
      .map(fileName => ({ feature, name: fileName.slice(0, -'.form.json'.length) }))
  })
}

export function readFormSpec(repositoryRoot: string, feature: string, name: string) {
  const match = listFormSpecs(repositoryRoot).find(spec => spec.feature === feature && spec.name === name)

  if (!match) {
    throw new GeneratorError(`No existe el spec ${feature}/${name}.`, 404)
  }

  const specPath = path.join(repositoryRoot, 'src/features', feature, 'forms', `${name}.form.json`)
  return parseFormSpec(JSON.parse(readFileSync(specPath, 'utf8')))
}

const referenceRoots = ['src', 'shared', 'server', 'tests']

function readSourceFiles(repositoryRoot: string) {
  const files = new Map<string, string>()
  const walk = (relativeDirectory: string) => {
    const absoluteDirectory = path.join(repositoryRoot, relativeDirectory)
    if (!existsSync(absoluteDirectory)) return

    for (const entry of readdirSync(absoluteDirectory, { withFileTypes: true })) {
      const relativePath = path.posix.join(relativeDirectory, entry.name)
      if (entry.isDirectory() && entry.name !== 'node_modules') walk(relativePath)
      else if (/\.tsx?$/.test(entry.name)) files.set(relativePath, readFileSync(path.join(repositoryRoot, relativePath), 'utf8'))
    }
  }

  for (const root of referenceRoots) walk(root)
  return files
}

function findReferences(files: Map<string, string>, identifiers: string[], ignoredPaths: ReadonlySet<string> = new Set()) {
  const pattern = new RegExp(`\\b(?:${identifiers.join('|')})\\b`)

  return [...files]
    .filter(([filePath, content]) => !ignoredPaths.has(filePath) && pattern.test(content))
    .map(([filePath]) => filePath)
    .sort()
}

export function listFormSummaries(repositoryRoot: string): FormSummary[] {
  const files = readSourceFiles(repositoryRoot)

  return listFormSpecs(repositoryRoot).map(({ feature, name }) => {
    const specPath = path.join(repositoryRoot, 'src/features', feature, 'forms', `${name}.form.json`)
    const updatedAt = statSync(specPath).mtime.toISOString()

    try {
      const spec = parseFormSpec(JSON.parse(readFileSync(specPath, 'utf8')))
      const names = getFormNames(spec)
      return { feature, name, spec, updatedAt, usages: findReferences(files, [names.componentName], new Set([names.paths.component])) }
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error), feature, name, spec: null, updatedAt, usages: [] }
    }
  })
}

/** Con una action existente, su nombre en kebab-case; si no, el de la action que genera el formulario. */
function formActionName(spec: FormSpec) {
  const existingKey = spec.action.source === 'existing' ? spec.action.existing?.split('.')[1] : undefined
  return existingKey ? toKebabCase(existingKey) : spec.action.name
}

/** La action que llama el formulario, como `feature.accion`, o `null` si no envía a ninguna. */
function formActionReference(spec: FormSpec) {
  if (!spec.action.enabled) return null
  if (spec.action.source === 'existing') return spec.action.existing ?? null
  const names = getFormNames(spec)
  return `${names.featureKey}.${names.actionKey}`
}

const generatedActionOf = (spec: FormSpec | null) =>
  spec?.action.enabled && spec.action.source !== 'existing' ? formActionReference(spec) : null

function readSavedSpec(repositoryRoot: string, relativePath: string) {
  const source = readIfExists(path.join(repositoryRoot, relativePath))
  try {
    return source ? parseFormSpec(JSON.parse(source)) : null
  } catch {
    return null
  }
}

function toActionFileOptions(spec: FormSpec, roles: FormActionFileOptions['roles']): FormActionFileOptions {
  const names = getFormNames(spec)

  return {
    access: spec.action.access,
    actionName: formActionName(spec),
    featureDirectoryName: spec.feature,
    featureKey: names.featureKey,
    formName: names.formName,
    permissions: spec.action.permissions,
    roles,
    title: spec.title,
  }
}

export function readCrudResourcesOfForm(repositoryRoot: string, spec: Pick<FormSpec, 'feature' | 'name'>) {
  const directory = path.join(repositoryRoot, 'server/services', spec.feature)
  if (!existsSync(directory)) return []

  const formSchemaImport = `/${spec.feature}/${normalizeFormName(spec.name)}-form.schema'`

  return readdirSync(directory)
    .filter(file => file.endsWith('.service.ts'))
    .flatMap(file => {
      const source = readFileSync(path.join(directory, file), 'utf8')
      const resource = source.includes(formSchemaImport) ? readCrudResourceOfService(repositoryRoot, source) : null
      return resource ? [resource] : []
    })
}

function crudContractNotes(repositoryRoot: string, spec: FormSpec) {
  return readCrudResourcesOfForm(repositoryRoot, spec).flatMap(
    resource => crudFormCompatibility({ fields: getFields(spec), name: spec.name }, resource).notes
  )
}

/** Actions con entrada de cada feature: el helper de `lib/<feature>.actions.ts` y el schema de su contrato. */
export function listFormActions(repositoryRoot: string): FormActionOption[] {
  const inputSchemas = new Map<string, string>()
  const contractsDirectory = path.join(repositoryRoot, 'shared/contracts')

  for (const file of readdirSync(contractsDirectory).filter(entry => entry.endsWith('.contracts.ts'))) {
    const source = readFileSync(path.join(contractsDirectory, file), 'utf8')
    for (const { name, inputSchema, responseType } of readActionContractDeclarations(source)) {
      if (inputSchema && responseType === 'json') inputSchemas.set(name, inputSchema)
    }
  }

  return listFeatures(repositoryRoot).flatMap(feature => {
    const source = readIfExists(path.join(repositoryRoot, 'src/features', feature, 'lib', `${feature}.actions.ts`))
    // Las de carga de tablas reciben el descriptor de la tabla, no datos de un formulario, aunque además tengan un
    // helper de `createServerAction`, como las que genera `generate:crud`.
    const tableLoads = new Set([...source.matchAll(/createTableFetchAction\(\s*'([^']+)'/g)].map(([, name]) => name))
    return [...source.matchAll(/export const (\w+) = (?:createServerAction|createTableMutationAction)\(\s*'([^']+)'/g)].flatMap(
      ([, helper, name = '']) => {
        const inputSchema = inputSchemas.get(name)
        return inputSchema && !tableLoads.has(name) ? [{ feature, helper, inputSchema, name }] : []
      }
    )
  })
}

function resolveExistingAction(repositoryRoot: string, spec: FormSpec): FormSubmitTarget & { inputSchema: string } {
  const action = listFormActions(repositoryRoot).find(option => option.feature === spec.feature && option.name === spec.action.existing)

  if (!action) {
    throw new GeneratorError(
      `La action ${spec.action.existing} debe recibir datos, responder JSON y tener helper en src/features/${spec.feature}/lib/${spec.feature}.actions.ts.`,
      404
    )
  }

  return { helper: action.helper, inputSchema: action.inputSchema, sendsPayload: action.inputSchema !== getFormNames(spec).schemaName }
}

export function planFormFiles(repositoryRoot: string, spec: FormSpec): FormFilePlan {
  if (!listFeatures(repositoryRoot).includes(spec.feature)) {
    throw new GeneratorError(`La feature "${spec.feature}" no existe o no tiene manifest.`)
  }

  let roles: FormActionFileOptions['roles']
  try {
    roles = parseAppRoleKeys(spec.action.roles.join(','))
  } catch (error) {
    throw new GeneratorError(error instanceof Error ? error.message : String(error))
  }

  if ((roles.length > 0 || spec.action.permissions.length > 0) && spec.action.access === 'public') {
    throw new GeneratorError('Los roles y permisos solo aplican a actions protegidas.')
  }

  const names = getFormNames(spec)
  const notice = generatedFileNotice(spec).split('\n')[0]
  const notes: string[] = []
  const drafts: Array<{ path: string; after: string }> = []
  const existingAction = spec.action.enabled && spec.action.source === 'existing' ? resolveExistingAction(repositoryRoot, spec) : undefined

  for (const [relativePath, source] of [
    [names.paths.schema, emitSchemaFile(spec)],
    [names.paths.component, emitComponentFile(spec, existingAction)],
  ] as const) {
    const current = readIfExists(path.join(repositoryRoot, relativePath))

    // Nunca se pisa un archivo escrito a mano con el mismo nombre.
    if (current && !current.startsWith(notice)) {
      throw new GeneratorError(`${relativePath} ya existe y no fue generado por el editor. Usa otro nombre de formulario.`, 409)
    }

    drafts.push({ after: source, path: relativePath })
  }

  if (existingAction?.sendsPayload) {
    notes.push(
      `${spec.action.existing} valida con ${existingAction.inputSchema}, no con el schema del formulario: el formulario le envía ` +
        `${names.payloadFunctionName}(values). Revisar con bun run check:types que los campos coincidan.`
    )
  } else if (spec.action.enabled && spec.action.source !== 'existing') {
    const options = toActionFileOptions(spec, roles)
    const contractsSource = readIfExists(path.join(repositoryRoot, names.paths.contracts))

    if (contractsSource && hasContractAction(contractsSource, options)) {
      notes.push(`La action ${names.featureKey}.${names.actionKey} ya existe; se conservan su contrato, la server action y el helper.`)
    } else if (spec.action.source === 'endpoint' && spec.action.endpoint) {
      const workspace = createWorkspace(repositoryRoot)
      planFormEndpointAction(workspace, spec.feature, {
        endpoint: spec.action.endpoint,
        form: {
          payloadFunctionName: names.payloadFunctionName,
          schemaModule: `${spec.feature}/${names.formName}-form.schema`,
          schemaName: names.schemaName,
          title: spec.title,
        },
        name: spec.action.name,
        permissions: spec.action.permissions,
        roles: spec.action.roles,
      })
      drafts.push(...workspace.changes().map(change => ({ after: change.content, path: change.path })))
    } else {
      const serverSource = readIfExists(path.join(repositoryRoot, names.paths.serverActions))
      const clientSource = readIfExists(path.join(repositoryRoot, names.paths.clientActions))

      try {
        ensureUniqueActionName(createWorkspace(repositoryRoot), `${names.featureKey}.${names.actionKey}`)
        drafts.push(
          {
            after: contractsSource ? appendActionToContractsFile(contractsSource, options) : createContractsFile(options),
            path: names.paths.contracts,
          },
          {
            after: serverSource ? appendActionToServerFile(serverSource, options) : createServerActionFile(options),
            path: names.paths.serverActions,
          },
          {
            after: clientSource ? appendActionToClientFile(clientSource, options) : createClientActionFile(options),
            path: names.paths.clientActions,
          }
        )
      } catch (error) {
        throw new GeneratorError(error instanceof Error ? error.message : String(error), 409)
      }
    }
  }

  const previousAction = generatedActionOf(readSavedSpec(repositoryRoot, names.paths.spec))
  if (previousAction && previousAction !== formActionReference(spec)) {
    notes.push(
      `El formulario deja de usar ${previousAction}: su contrato, la server action y el helper se conservan. Si nada más la usa, eliminarlos a mano.`
    )
  }

  drafts.push({ after: `${JSON.stringify(spec, null, 2)}\n`, path: names.paths.spec })
  notes.push(...crudContractNotes(repositoryRoot, spec))

  const files = drafts.map(({ after, path: relativePath }): PlannedFile => {
    const before = readIfExists(path.join(repositoryRoot, relativePath))
    const formatted = formatSource(repositoryRoot, relativePath, after)
    const status: PlannedFileStatus = !before ? 'create' : before === formatted ? 'unchanged' : 'update'

    return { after: formatted, before, beforeHash: hashContent(before), path: relativePath, status }
  })

  return { files, notes }
}

/**
 * Escribe el plan si los archivos siguen como estaban cuando se revisó el diff;
 * así no se pierden ediciones hechas entre la vista previa y la aplicación.
 */
export function applyFormFiles(repositoryRoot: string, spec: FormSpec, expectedHashes: Record<string, string>) {
  const plan = planFormFiles(repositoryRoot, spec)
  const changed = plan.files.filter(file => file.status !== 'unchanged')

  for (const file of plan.files) {
    if (expectedHashes[file.path] !== file.beforeHash) {
      throw new GeneratorError(`${file.path} cambió desde la vista previa. Revisa los cambios de nuevo.`, 409)
    }
  }

  for (const file of changed) {
    const absolutePath = path.join(repositoryRoot, file.path)
    mkdirSync(path.dirname(absolutePath), { recursive: true })
    writeFileSync(absolutePath, file.after, 'utf8')
  }

  const names = getFormNames(spec)
  const touchedActions = changed.some(file => file.path === names.paths.contracts || file.path === names.paths.serverActions)

  if (touchedActions) {
    execFileSync('bun', ['run', 'generate:codegen'], { cwd: repositoryRoot, stdio: 'ignore' })
  }

  return { notes: plan.notes, written: changed.map(file => file.path) }
}

export function planFormDeletion(repositoryRoot: string, feature: string, name: string): FormDeletionPlan {
  const spec = readFormSpec(repositoryRoot, feature, name)
  const names = getFormNames(spec)

  if (spec.feature !== feature || names.formName !== name) {
    throw new GeneratorError(`El spec ${feature}/${name} declara otra feature o nombre; corrígelo antes de eliminarlo.`, 409)
  }

  const notice = generatedFileNotice(spec).split('\n')[0]
  const notes: string[] = []
  const drafts: Array<{ after: string | null; path: string }> = [{ after: null, path: names.paths.spec }]

  for (const relativePath of [names.paths.schema, names.paths.component]) {
    const current = readIfExists(path.join(repositoryRoot, relativePath))
    if (!current) continue

    if (!current.startsWith(notice)) {
      throw new GeneratorError(`${relativePath} no fue generado por el editor; elimínalo a mano si corresponde.`, 409)
    }

    drafts.push({ after: null, path: relativePath })
  }

  let removesAction = false

  if (spec.action.enabled) {
    const options = toActionFileOptions(spec, [])
    const contracts = readIfExists(path.join(repositoryRoot, names.paths.contracts))
    const contractRemoval = contracts ? removeActionFromContractsFile(contracts, options) : null

    if (contractRemoval?.found) {
      removesAction = true
      drafts.push({ after: contractRemoval.source, path: names.paths.contracts })

      const resultSchema = `shared/schemas/${spec.feature}/${spec.action.name}.schema.ts`
      if (spec.action.source === 'endpoint' && readIfExists(path.join(repositoryRoot, resultSchema))) {
        drafts.push({ after: null, path: resultSchema })
      }

      for (const [relativePath, remove] of [
        [names.paths.serverActions, removeActionFromServerFile],
        [names.paths.clientActions, removeActionFromClientFile],
      ] as const) {
        const current = readIfExists(path.join(repositoryRoot, relativePath))
        const removal = current ? remove(current, options) : null

        if (removal?.found) {
          drafts.push({ after: removal.source.trim() ? removal.source : null, path: relativePath })
        } else {
          notes.push(`No se encontró la action en ${relativePath}; revísalo a mano.`)
        }
      }
    } else {
      notes.push(
        `La action ${names.featureKey}.${toCamelCase(formActionName(spec))} no valida con el schema de este formulario; se conserva.`
      )
    }
  }

  const sourceFiles = readSourceFiles(repositoryRoot)
  for (const draft of drafts) {
    if (draft.after === null) sourceFiles.delete(draft.path)
    else sourceFiles.set(draft.path, draft.after)
  }

  const identifiers = [names.componentName, names.schemaName, names.inputTypeName, names.defaultsName]
  const actionKey = toCamelCase(formActionName(spec))
  if (removesAction) identifiers.push(`${actionKey}Action`, actionKey, `${toPascalCase(formActionName(spec))}Result`)

  const files = drafts.map(({ after, path: relativePath }): PlannedFile => {
    const before = readIfExists(path.join(repositoryRoot, relativePath))

    if (after === null) {
      return { after: '', before, beforeHash: hashContent(before), path: relativePath, status: 'delete' }
    }

    const formatted = formatSource(repositoryRoot, relativePath, after)
    return {
      after: formatted,
      before,
      beforeHash: hashContent(before),
      path: relativePath,
      status: before === formatted ? 'unchanged' : 'update',
    }
  })

  return { files, notes, usages: findReferences(sourceFiles, identifiers) }
}

export function applyFormDeletion(repositoryRoot: string, feature: string, name: string, expectedHashes: Record<string, string>) {
  const plan = planFormDeletion(repositoryRoot, feature, name)

  if (plan.usages.length > 0) {
    throw new GeneratorError(`El formulario se usa en ${plan.usages.join(', ')}. Quita esos usos antes de eliminarlo.`, 409)
  }

  for (const file of plan.files) {
    if (expectedHashes[file.path] !== file.beforeHash) {
      throw new GeneratorError(`${file.path} cambió desde la revisión. Revisa los cambios de nuevo.`, 409)
    }
  }

  const changed = plan.files.filter(file => file.status !== 'unchanged')

  for (const file of changed) {
    const absolutePath = path.join(repositoryRoot, file.path)
    if (file.status === 'delete') rmSync(absolutePath, { force: true })
    else writeFileSync(absolutePath, file.after, 'utf8')
  }

  const formsDirectory = path.join(repositoryRoot, 'src/features', feature, 'forms')
  if (existsSync(formsDirectory) && readdirSync(formsDirectory).length === 0) rmdirSync(formsDirectory)

  if (changed.some(file => file.path.startsWith('shared/contracts/') || file.path.startsWith('server/actions/'))) {
    execFileSync('bun', ['run', 'generate:codegen'], { cwd: repositoryRoot, stdio: 'ignore' })
  }

  return { changed: changed.map(file => file.path), notes: plan.notes }
}
