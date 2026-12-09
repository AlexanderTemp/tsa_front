import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import type { NbasePermission } from '../../../shared/generated/nbase-permissions'
import type { OpenApiDocument } from '../../../src/dev/contract-checker/core/openapi-contract'
import type { ActionOptions } from '../../../src/dev/feature-builder/core/generator-options'
import { readActionContractDeclarations } from '../action-contracts'
import { type AppRoleKey, formatAccessRuleLines, parseAppRoleKeys } from '../app-roles'
import { describeNbaseEndpoint } from '../nbase-endpoints'
import { nbaseSnapshotFile } from '../nbase-openapi'
import { endpointActionTemplate, type FormEndpointNames, formEndpointActionTemplate } from './endpoint-action'
import { GeneratorError } from './errors'
import { toCamelCase, toPascalCase } from './naming'
import type { GeneratorWorkspace } from './workspace'

export type ImportSpec = { module: string; names: string[] }

export type ActionTemplate = {
  contractImports: ImportSpec[]
  input?: { schema: string }
  payloadType: string
  schema: string
  serverAction: string
  serverImports: ImportSpec[]
}

type ActionAccess = ActionOptions['access']

type ActionNames = {
  access: ActionAccess
  actionName: string
  featureDirectoryName: string
  featureKey: string
  permissions: NbasePermission[]
  roles: AppRoleKey[]
}

export function ensureFeatureExists(workspace: GeneratorWorkspace, featureDirectoryName: string) {
  if (!workspace.exists(`src/features/${featureDirectoryName}/manifest.tsx`)) {
    throw new GeneratorError(`La feature "${featureDirectoryName}" no existe o no tiene manifest.`)
  }
}

export function parseRoles(roles: readonly string[]) {
  try {
    return parseAppRoleKeys(roles.join(','))
  } catch (error) {
    throw new GeneratorError(error instanceof Error ? error.message : String(error))
  }
}

export function appendUniqueImport(source: string, statement: string) {
  return source.includes(statement) ? source : `${statement}\n${source}`
}

export function appendImportForIdentifier(source: string, identifier: string, statement: string) {
  return source.includes(identifier) ? source : `${statement}\n${source}`
}

export function insertBefore(source: string, marker: string, block: string) {
  const markerIndex = source.indexOf(marker)

  if (markerIndex === -1) {
    throw new GeneratorError(`No se encontró el marcador esperado: ${marker}`, 409)
  }

  return `${source.slice(0, markerIndex)}${block}${source.slice(markerIndex)}`
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Solo cuenta si el nombre queda disponible tal cual: `{ x as y }` no importa `x`. */
export function isImported(source: string, name: string) {
  return new RegExp(`import\\s+(?:type\\s+)?\\{[^}]*\\b${escapeRegExp(name)}\\b(?!\\s+as\\s)[^}]*\\}\\s+from`).test(source)
}

export function addNamedImports(source: string, { module, names: requested }: ImportSpec) {
  const names = requested.filter(name => !isImported(source, name.replace(/^type /, '')))
  if (names.length === 0) return source

  const pattern = new RegExp(`^import \\{([^}]*)\\} from '${escapeRegExp(module)}'$`, 'm')
  const match = pattern.exec(source)

  if (!match) {
    return `import { ${names.join(', ')} } from '${module}'\n${source}`
  }

  const current = (match[1] ?? '')
    .split(',')
    .map(name => name.trim())
    .filter(Boolean)
  const merged = [...current, ...names.filter(name => !current.includes(name))]
  return source.replace(match[0], `import { ${merged.join(', ')} } from '${module}'`)
}

function exampleTemplate({ actionName, featureDirectoryName, featureKey }: ActionNames): ActionTemplate {
  const actionKey = toCamelCase(actionName)
  const actionSchemaName = `${actionKey}Schema`
  const actionPayloadType = `${toPascalCase(actionName)}Payload`
  const contractsConstName = `${featureKey}ActionContracts`
  const schemaModule = `../schemas/${featureDirectoryName}/${actionName}.schema`

  return {
    contractImports: [{ module: schemaModule, names: [actionSchemaName] }],
    payloadType: `type ${actionPayloadType} = {
  data: {
    feature: string
    generatedAt: string
    requestedAt?: string
  }
}`,
    schema: `import { z } from 'zod'

export const ${actionSchemaName} = z.object({
  requestedAt: z.string().optional(),
})

`,
    serverAction: `type ${actionPayloadType} = InferActionSuccess<(typeof ${contractsConstName})['${actionKey}']>

const ${actionKey} = ACTION_FACTORY(${contractsConstName}.${actionKey}, ACTION_ARGS => {
  const data: ${actionPayloadType}['data'] = {
    feature: '${featureDirectoryName}',
    generatedAt: new Date().toISOString(),
    ...(input.requestedAt ? { requestedAt: input.requestedAt } : {}),
  }

  return {
    status: 'success' as const,
    message: '${toPascalCase(actionName)} completado.',
    data,
  }
})`,
    serverImports: [{ module: '../../../shared/core/action-contract', names: ['type InferActionSuccess'] }],
  }
}

function contractEntry({ access, actionName, featureKey, permissions, roles }: ActionNames, template: ActionTemplate) {
  const actionKey = toCamelCase(actionName)
  const input = template.input ?? { schema: `${actionKey}Schema` }
  const defineContractName = access === 'protected' ? 'defineProtectedActionContract' : 'definePublicActionContract'

  return `  ${actionKey}: ${defineContractName}<${toPascalCase(actionName)}Payload>()({
    name: '${featureKey}.${actionKey}',
    inputSchema: ${input.schema},
${formatAccessRuleLines({ permissions, roles }, '    ')}  }),
`
}

function withContractImports(source: string, names: ActionNames, template: ActionTemplate) {
  const defineContractName = names.access === 'protected' ? 'defineProtectedActionContract' : 'definePublicActionContract'
  let nextSource = source
  for (const spec of template.contractImports.toReversed()) {
    nextSource = addNamedImports(nextSource, spec)
  }
  if (names.roles.length > 0) {
    nextSource = addNamedImports(nextSource, { module: '../core/roles', names: ['appRoles'] })
  }
  return addNamedImports(nextSource, { module: '../core/action-contract', names: [defineContractName] })
}

function createContractsFile(names: ActionNames, template: ActionTemplate) {
  const contractsConstName = `${names.featureKey}ActionContracts`
  const body = `${template.payloadType}

const ${contractsConstName} = {
${contractEntry(names, template)}} as const

export { ${contractsConstName} }
export default ${contractsConstName}
`
  return withContractImports(`\n${body}`, names, template)
}

function appendActionToContractsFile(source: string, names: ActionNames, template: ActionTemplate) {
  const contractsConstName = `${names.featureKey}ActionContracts`
  const actionKey = toCamelCase(names.actionName)

  if (source.includes(`${actionKey}:`) || source.includes(`'${names.featureKey}.${actionKey}'`)) {
    throw new GeneratorError(`La action "${names.featureKey}.${actionKey}" ya existe en contracts.`, 409)
  }

  let nextSource = withContractImports(source, names, template)
  nextSource = insertBefore(nextSource, `const ${contractsConstName} = {`, `${template.payloadType}\n\n`)
  return nextSource.replace(`const ${contractsConstName} = {\n`, `const ${contractsConstName} = {\n${contractEntry(names, template)}`)
}

function resolveServerAction(names: ActionNames, template: ActionTemplate) {
  const actionFactory = names.access === 'protected' ? 'protectedAction' : 'publicAction'
  return template.serverAction
    .replace('ACTION_FACTORY', actionFactory)
    .replace('ACTION_ARGS', names.access === 'protected' ? 'async (input, _token)' : 'async input')
}

function withServerImports(source: string, names: ActionNames, template: ActionTemplate) {
  const contractsConstName = `${names.featureKey}ActionContracts`
  const actionFactory = names.access === 'protected' ? 'protectedAction' : 'publicAction'

  let nextSource = source
  for (const spec of template.serverImports.toReversed()) {
    nextSource = addNamedImports(nextSource, spec)
  }
  nextSource = addNamedImports(nextSource, { module: '../../utils/server-action.utils', names: [actionFactory] })
  return addNamedImports(nextSource, {
    module: `../../../shared/contracts/${names.featureDirectoryName}.contracts`,
    names: [contractsConstName],
  })
}

function createServerActionFile(names: ActionNames, template: ActionTemplate) {
  const contractsConstName = `${names.featureKey}ActionContracts`
  const actionGroupName = `${names.featureKey}ServerActions`
  const actionKey = toCamelCase(names.actionName)

  return withServerImports(
    `
${resolveServerAction(names, template)}

const ${actionGroupName} = {
  [${contractsConstName}.${actionKey}.name]: ${actionKey},
} as const

export default ${actionGroupName}
`,
    names,
    template
  )
}

function appendActionToServerFile(source: string, names: ActionNames, template: ActionTemplate) {
  const contractsConstName = `${names.featureKey}ActionContracts`
  const actionKey = toCamelCase(names.actionName)
  const actionGroupName = `${names.featureKey}ServerActions`

  if (source.includes(`const ${actionKey} =`) || source.includes(`[${contractsConstName}.${actionKey}.name]`)) {
    throw new GeneratorError(`La action "${names.featureKey}.${actionKey}" ya existe en server/actions.`, 409)
  }

  let nextSource = withServerImports(source, names, template)
  nextSource = insertBefore(nextSource, `const ${actionGroupName} = {`, `${resolveServerAction(names, template)}\n\n`)
  return nextSource.replace(
    `const ${actionGroupName} = {\n`,
    `const ${actionGroupName} = {\n  [${contractsConstName}.${actionKey}.name]: ${actionKey},\n`
  )
}

function createClientActionFile(featureKey: string, actionName: string) {
  return `import { createServerAction } from '@/shared/lib/client-action'

export const ${toCamelCase(actionName)}Action = createServerAction('${featureKey}.${toCamelCase(actionName)}')
`
}

function appendActionToClientFile(source: string, featureKey: string, actionName: string) {
  const actionKey = toCamelCase(actionName)
  const helperName = `${actionKey}Action`

  if (source.includes(`export const ${helperName} =`)) {
    throw new GeneratorError(`La helper action "${helperName}" ya existe en cliente.`, 409)
  }

  const nextSource = appendUniqueImport(source, "import { createServerAction } from '@/shared/lib/client-action'")
  return `${nextSource.trimEnd()}\n\nexport const ${helperName} = createServerAction('${featureKey}.${actionKey}')\n`
}

export function ensureUniqueActionName(workspace: GeneratorWorkspace, actionName: string) {
  const directory = path.join(workspace.root, 'shared/contracts')
  const files = new Set([
    ...(existsSync(directory)
      ? readdirSync(directory)
          .filter(file => file.endsWith('.contracts.ts'))
          .map(file => `shared/contracts/${file}`)
      : []),
    ...workspace
      .changes()
      .map(change => change.path)
      .filter(file => file.startsWith('shared/contracts/') && file.endsWith('.contracts.ts')),
  ])
  const existingFile = [...files].find(file =>
    readActionContractDeclarations(workspace.read(file) ?? '').some(contract => contract.name === actionName)
  )

  if (existingFile) {
    throw new GeneratorError(`Ya existe una action "${actionName}" en ${existingFile}. Elige otro nombre.`, 409)
  }
}

function readContract(workspace: GeneratorWorkspace) {
  return JSON.parse(readFileSync(path.join(workspace.root, nbaseSnapshotFile), 'utf8')) as OpenApiDocument
}

type ActionFiles = { client: string; contracts: string; schema: string; server: string }

function actionFiles(featureDirectoryName: string, actionName: string): ActionFiles {
  return {
    client: `src/features/${featureDirectoryName}/lib/${featureDirectoryName}.actions.ts`,
    contracts: `shared/contracts/${featureDirectoryName}.contracts.ts`,
    schema: `shared/schemas/${featureDirectoryName}/${actionName}.schema.ts`,
    server: `server/actions/${featureDirectoryName}/${featureDirectoryName}.actions.ts`,
  }
}

function actionNames(featureDirectoryName: string, options: Pick<ActionOptions, 'access' | 'name' | 'permissions' | 'roles'>): ActionNames {
  return {
    access: options.access,
    actionName: options.name,
    featureDirectoryName,
    featureKey: toCamelCase(featureDirectoryName),
    permissions: options.permissions,
    roles: parseRoles(options.roles),
  }
}

function checkNewAction(workspace: GeneratorWorkspace, featureDirectoryName: string, actionName: string) {
  ensureFeatureExists(workspace, featureDirectoryName)
  const files = actionFiles(featureDirectoryName, actionName)

  if (workspace.exists(files.schema)) {
    throw new GeneratorError(`El schema ya existe: ${files.schema}`, 409)
  }
  ensureUniqueActionName(workspace, `${toCamelCase(featureDirectoryName)}.${toCamelCase(actionName)}`)
  return files
}

function writeAction(workspace: GeneratorWorkspace, files: ActionFiles, names: ActionNames, template: ActionTemplate) {
  const contracts = workspace.read(files.contracts)
  const server = workspace.read(files.server)
  const client = workspace.read(files.client)

  workspace.write(files.schema, template.schema)
  workspace.write(
    files.contracts,
    contracts === null ? createContractsFile(names, template) : appendActionToContractsFile(contracts, names, template)
  )
  workspace.write(
    files.server,
    server === null ? createServerActionFile(names, template) : appendActionToServerFile(server, names, template)
  )
  workspace.write(
    files.client,
    client === null
      ? createClientActionFile(names.featureKey, names.actionName)
      : appendActionToClientFile(client, names.featureKey, names.actionName)
  )
}

export function planAction(workspace: GeneratorWorkspace, featureDirectoryName: string, options: ActionOptions) {
  const files = checkNewAction(workspace, featureDirectoryName, options.name)
  const names = actionNames(featureDirectoryName, options)
  const template = options.endpoint
    ? (() => {
        const document = readContract(workspace)
        return endpointActionTemplate(document, describeNbaseEndpoint(document, options.endpoint), {
          actionName: options.name,
          contractsConstName: `${names.featureKey}ActionContracts`,
          featureDirectoryName,
        })
      })()
    : exampleTemplate(names)

  writeAction(workspace, files, names, template)
}

type FormEndpointActionOptions = Pick<ActionOptions, 'name' | 'permissions' | 'roles'> & {
  endpoint: string
  form: FormEndpointNames['form']
}

/** Action nueva de un formulario del editor que envía sus valores a un endpoint del contrato. */
export function planFormEndpointAction(workspace: GeneratorWorkspace, featureDirectoryName: string, options: FormEndpointActionOptions) {
  const files = checkNewAction(workspace, featureDirectoryName, options.name)
  const names = actionNames(featureDirectoryName, { ...options, access: 'protected' })
  const document = readContract(workspace)
  const endpoint = describeNbaseEndpoint(document, options.endpoint)
  const routeFields = endpoint.fields.filter(field => field.source !== 'body' && (field.source === 'path' || field.required))

  if (routeFields.length > 0) {
    throw new GeneratorError(
      `${options.endpoint} necesita ${routeFields.map(field => field.name).join(', ')} además del cuerpo, y el formulario no los tiene. ` +
        'Crear la action con generate:action y conectarla como action existente, o pasar submitAction desde la pantalla.'
    )
  }
  if (!endpoint.fields.some(field => field.source === 'body')) {
    throw new GeneratorError(`${options.endpoint} no recibe un cuerpo con campos: no hay datos del formulario que enviarle.`)
  }

  const template = formEndpointActionTemplate(document, endpoint, {
    actionName: options.name,
    contractsConstName: `${names.featureKey}ActionContracts`,
    featureDirectoryName,
    form: options.form,
  })
  writeAction(workspace, files, names, template)
}
