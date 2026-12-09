import ts from 'typescript'
import type { NbasePermission } from '../../shared/generated/nbase-permissions'
import { type AppRoleKey, formatAccessRuleLines } from './app-roles'
import { appendImportForIdentifier, appendUniqueImport, insertBefore, isImported } from './generators/action'
import { singleQuoted, toCamelCase, toPascalCase } from './generators/naming'

type ActionAccess = 'public' | 'protected'

export type FormActionFileOptions = {
  access: ActionAccess
  actionName: string
  featureDirectoryName: string
  featureKey: string
  formName: string
  permissions: NbasePermission[]
  roles: AppRoleKey[]
  title: string
}

function getSchemaFileBaseName(formName: string) {
  return `${formName}-form`
}

function getFormSchemaName(formName: string) {
  return `${toCamelCase(formName)}FormSchema`
}

function getFormInputTypeName(formName: string) {
  return `${toPascalCase(formName)}FormInput`
}

function fail(message: string): never {
  throw new Error(message)
}

export function createContractsFile(options: FormActionFileOptions) {
  const contractsConstName = `${options.featureKey}ActionContracts`
  const actionKey = toCamelCase(options.actionName)
  const actionPayloadType = `${toPascalCase(options.actionName)}Payload`
  const defineContractName = options.access === 'protected' ? 'defineProtectedActionContract' : 'definePublicActionContract'
  const formInputTypeName = getFormInputTypeName(options.formName)
  const formSchemaName = getFormSchemaName(options.formName)
  const schemaFileBaseName = getSchemaFileBaseName(options.formName)

  return `import { ${defineContractName} } from '../core/action-contract'
${options.roles.length > 0 ? "import { appRoles } from '../core/roles'\n" : ''}import type { ${formInputTypeName} } from '../schemas/${options.featureDirectoryName}/${schemaFileBaseName}.schema'
import { ${formSchemaName} } from '../schemas/${options.featureDirectoryName}/${schemaFileBaseName}.schema'

type ${actionPayloadType} = {
  data: {
    feature: string
    form: string
    receivedAt: string
    values: ${formInputTypeName}
  }
}

const ${contractsConstName} = {
  ${actionKey}: ${defineContractName}<${actionPayloadType}>()({
    name: '${options.featureKey}.${actionKey}',
    inputSchema: ${formSchemaName},
${formatAccessRuleLines(options, '    ')}  }),
} as const

export { ${contractsConstName} }
export default ${contractsConstName}
`
}

export function appendActionToContractsFile(source: string, options: FormActionFileOptions) {
  const contractsConstName = `${options.featureKey}ActionContracts`
  const actionKey = toCamelCase(options.actionName)
  const actionPayloadType = `${toPascalCase(options.actionName)}Payload`
  const defineContractName = options.access === 'protected' ? 'defineProtectedActionContract' : 'definePublicActionContract'
  const formInputTypeName = getFormInputTypeName(options.formName)
  const formSchemaName = getFormSchemaName(options.formName)
  const schemaFileBaseName = getSchemaFileBaseName(options.formName)

  if (source.includes(`${actionKey}:`) || source.includes(`'${options.featureKey}.${actionKey}'`)) {
    fail(`La action "${options.featureKey}.${actionKey}" ya existe en contracts.`)
  }

  let nextSource = source
  nextSource = appendImportForIdentifier(nextSource, defineContractName, `import { ${defineContractName} } from '../core/action-contract'`)
  if (options.roles.length > 0) {
    nextSource = appendUniqueImport(nextSource, "import { appRoles } from '../core/roles'")
  }
  nextSource = appendUniqueImport(
    nextSource,
    `import type { ${formInputTypeName} } from '../schemas/${options.featureDirectoryName}/${schemaFileBaseName}.schema'`
  )
  nextSource = appendUniqueImport(
    nextSource,
    `import { ${formSchemaName} } from '../schemas/${options.featureDirectoryName}/${schemaFileBaseName}.schema'`
  )

  const payloadAlias = `
type ${actionPayloadType} = {
  data: {
    feature: string
    form: string
    receivedAt: string
    values: ${formInputTypeName}
  }
}

`

  if (!nextSource.includes(`type ${actionPayloadType} = {`)) {
    nextSource = insertBefore(nextSource, `const ${contractsConstName} = {`, payloadAlias)
  }

  const propertyBlock = `  ${actionKey}: ${defineContractName}<${actionPayloadType}>()({
    name: '${options.featureKey}.${actionKey}',
    inputSchema: ${formSchemaName},
${formatAccessRuleLines(options, '    ')}  }),
`

  return nextSource.replace(`const ${contractsConstName} = {\n`, `const ${contractsConstName} = {\n${propertyBlock}`)
}

export function createServerActionFile(options: FormActionFileOptions) {
  const contractsConstName = `${options.featureKey}ActionContracts`
  const actionKey = toCamelCase(options.actionName)
  const actionPayloadType = `${toPascalCase(options.actionName)}Payload`
  const actionGroupName = `${options.featureKey}ServerActions`
  const actionFactory = options.access === 'protected' ? 'protectedAction' : 'publicAction'

  return `import type { InferActionSuccess } from '../../../shared/core/action-contract'
import { ${contractsConstName} } from '../../../shared/contracts/${options.featureDirectoryName}.contracts'
import { ${actionFactory} } from '../../utils/server-action.utils'

type ${actionPayloadType} = InferActionSuccess<(typeof ${contractsConstName})['${actionKey}']>

const ${actionKey} = ${actionFactory}(${contractsConstName}.${actionKey}, ${options.access === 'protected' ? 'async (input, _token)' : 'async input'} => {
  const data: ${actionPayloadType}['data'] = {
    feature: '${options.featureDirectoryName}',
    form: '${options.formName}',
    receivedAt: new Date().toISOString(),
    values: input,
  }

  return {
    status: 'success' as const,
    message: '${singleQuoted(options.title)} enviado correctamente.',
    data,
  }
})

const ${actionGroupName} = {
  [${contractsConstName}.${actionKey}.name]: ${actionKey},
} as const

export default ${actionGroupName}
`
}

export function appendActionToServerFile(source: string, options: FormActionFileOptions) {
  const contractsConstName = `${options.featureKey}ActionContracts`
  const actionKey = toCamelCase(options.actionName)
  const actionPayloadType = `${toPascalCase(options.actionName)}Payload`
  const actionGroupName = `${options.featureKey}ServerActions`
  const actionFactory = options.access === 'protected' ? 'protectedAction' : 'publicAction'

  if (source.includes(`const ${actionKey} =`) || source.includes(`[${contractsConstName}.${actionKey}.name]`)) {
    fail(`La action "${options.featureKey}.${actionKey}" ya existe en server/actions.`)
  }

  let nextSource = source
  nextSource = appendUniqueImport(nextSource, "import type { InferActionSuccess } from '../../../shared/core/action-contract'")
  if (!isImported(nextSource, contractsConstName)) {
    nextSource = `import { ${contractsConstName} } from '../../../shared/contracts/${options.featureDirectoryName}.contracts'\n${nextSource}`
  }
  nextSource = appendImportForIdentifier(nextSource, actionFactory, `import { ${actionFactory} } from '../../utils/server-action.utils'`)

  const actionAlias = `
type ${actionPayloadType} = InferActionSuccess<(typeof ${contractsConstName})['${actionKey}']>

`

  if (!nextSource.includes(`type ${actionPayloadType} = InferActionSuccess`)) {
    nextSource = insertBefore(nextSource, `const ${actionGroupName} = {`, actionAlias)
  }

  const actionBlock = `
const ${actionKey} = ${actionFactory}(${contractsConstName}.${actionKey}, ${options.access === 'protected' ? 'async (input, _token)' : 'async input'} => {
  const data: ${actionPayloadType}['data'] = {
    feature: '${options.featureDirectoryName}',
    form: '${options.formName}',
    receivedAt: new Date().toISOString(),
    values: input,
  }

  return {
    status: 'success' as const,
    message: '${singleQuoted(options.title)} enviado correctamente.',
    data,
  }
})

`

  nextSource = insertBefore(nextSource, `const ${actionGroupName} = {`, actionBlock)
  return nextSource.replace(
    `const ${actionGroupName} = {\n`,
    `const ${actionGroupName} = {\n  [${contractsConstName}.${actionKey}.name]: ${actionKey},\n`
  )
}

export function createClientActionFile(options: FormActionFileOptions) {
  const actionKey = toCamelCase(options.actionName)

  return `import { createServerAction } from '@/shared/lib/client-action'

export const ${actionKey}Action = createServerAction('${options.featureKey}.${actionKey}')
`
}

export function appendActionToClientFile(source: string, options: FormActionFileOptions) {
  const actionKey = toCamelCase(options.actionName)
  const helperName = `${actionKey}Action`

  if (source.includes(`export const ${helperName} =`)) {
    fail(`La helper action "${helperName}" ya existe en cliente.`)
  }

  const nextSource = appendUniqueImport(source, "import { createServerAction } from '@/shared/lib/client-action'")

  return `${nextSource.trimEnd()}\n\nexport const ${helperName} = createServerAction('${options.featureKey}.${actionKey}')\n`
}

export function hasContractAction(source: string, options: FormActionFileOptions) {
  return source.includes(`'${options.featureKey}.${toCamelCase(options.actionName)}'`)
}

function parseSource(source: string) {
  return ts.createSourceFile('actions.ts', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
}

function getObjectLiteral(expression: ts.Expression | undefined): ts.ObjectLiteralExpression | null {
  if (!expression) return null
  if (ts.isObjectLiteralExpression(expression)) return expression
  if (ts.isAsExpression(expression) || ts.isSatisfiesExpression(expression) || ts.isParenthesizedExpression(expression)) {
    return getObjectLiteral(expression.expression)
  }
  return null
}

function findVariable(sourceFile: ts.SourceFile, name: string) {
  for (const statement of sourceFile.statements) {
    if (!ts.isVariableStatement(statement)) continue
    const declaration = statement.declarationList.declarations.find(item => ts.isIdentifier(item.name) && item.name.text === name)
    if (declaration) return { declaration, statement }
  }
  return null
}

function collectIdentifiers(node: ts.Node, names: Set<string>) {
  if (ts.isIdentifier(node)) names.add(node.text)
  ts.forEachChild(node, child => collectIdentifiers(child, names))
}

/**
 * Quita los nodos y, de los imports, solo los nombres que usaban esos nodos y quedaron sin uso:
 * no toca imports sin uso que ya existieran en el archivo.
 */
function removeNodes(source: string, nodes: ts.Node[]) {
  if (nodes.length === 0) return source

  const candidates = new Set<string>()
  for (const node of nodes) collectIdentifiers(node, candidates)

  const removeRanges = (text: string, ranges: Array<[number, number]>) =>
    [...ranges]
      .sort((left, right) => right[0] - left[0])
      .reduce((current, [start, end]) => current.slice(0, start) + current.slice(end), text)
  const withoutNodes = removeRanges(
    source,
    nodes.map(node => [node.getFullStart(), node.getEnd() + (/^\s*,/.exec(source.slice(node.getEnd()))?.[0].length ?? 0)])
  )

  const sourceFile = parseSource(withoutNodes)
  const used = new Set<string>()
  for (const statement of sourceFile.statements) {
    if (!ts.isImportDeclaration(statement)) collectIdentifiers(statement, used)
  }

  const importRanges: Array<[number, number]> = []
  for (const statement of sourceFile.statements) {
    if (!ts.isImportDeclaration(statement)) continue
    const bindings = statement.importClause?.namedBindings
    if (!bindings || !ts.isNamedImports(bindings) || statement.importClause?.name) continue

    const unused = bindings.elements.filter(element => candidates.has(element.name.text) && !used.has(element.name.text))
    if (unused.length === 0) continue

    if (unused.length === bindings.elements.length) {
      importRanges.push([statement.getFullStart(), statement.getEnd()])
    } else {
      for (const element of unused) {
        importRanges.push([
          element.getFullStart(),
          element.getEnd() + (/^\s*,/.exec(withoutNodes.slice(element.getEnd()))?.[0].length ?? 0),
        ])
      }
    }
  }

  return removeRanges(withoutNodes, importRanges)
}

type ActionRemoval = { found: boolean; source: string }

/**
 * Quita el contrato de la action solo si valida con el schema del formulario; así no se borra una
 * action existente que el formulario reutilizaba.
 */
export function removeActionFromContractsFile(source: string, options: FormActionFileOptions): ActionRemoval {
  const sourceFile = parseSource(source)
  const actionKey = toCamelCase(options.actionName)
  const schemaName = getFormSchemaName(options.formName)
  const schemaModule = `../schemas/${options.featureDirectoryName}/${getSchemaFileBaseName(options.formName)}.schema`
  const contracts = getObjectLiteral(findVariable(sourceFile, `${options.featureKey}ActionContracts`)?.declaration.initializer)
  const property = contracts?.properties.find(item => item.name && ts.isIdentifier(item.name) && item.name.text === actionKey)

  if (!property || !new RegExp(`\\binputSchema:\\s*${schemaName}\\b`).test(property.getText())) {
    return { found: false, source }
  }

  const nodes: ts.Node[] = [property]
  for (const statement of sourceFile.statements) {
    const isSchemaImport =
      ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier) && statement.moduleSpecifier.text === schemaModule
    const isPayloadType = ts.isTypeAliasDeclaration(statement) && statement.name.text === `${toPascalCase(options.actionName)}Payload`
    if (isSchemaImport || isPayloadType) nodes.push(statement)
  }

  return { found: true, source: removeNodes(source, nodes) }
}

export function removeActionFromServerFile(source: string, options: FormActionFileOptions): ActionRemoval {
  const sourceFile = parseSource(source)
  const actionKey = toCamelCase(options.actionName)
  const action = findVariable(sourceFile, actionKey)

  if (!action) {
    return { found: false, source }
  }

  const nodes: ts.Node[] = [action.statement]
  const registry = getObjectLiteral(findVariable(sourceFile, `${options.featureKey}ServerActions`)?.declaration.initializer)
  const entry = registry?.properties.find(
    item =>
      (ts.isPropertyAssignment(item) && ts.isIdentifier(item.initializer) && item.initializer.text === actionKey) ||
      (ts.isShorthandPropertyAssignment(item) && item.name.text === actionKey)
  )
  if (entry) nodes.push(entry)

  for (const statement of sourceFile.statements) {
    if (ts.isTypeAliasDeclaration(statement) && statement.name.text === `${toPascalCase(options.actionName)}Payload`) nodes.push(statement)
  }

  return { found: true, source: removeNodes(source, nodes) }
}

export function removeActionFromClientFile(source: string, options: FormActionFileOptions): ActionRemoval {
  const helper = findVariable(parseSource(source), `${toCamelCase(options.actionName)}Action`)
  return helper ? { found: true, source: removeNodes(source, [helper.statement]) } : { found: false, source }
}
