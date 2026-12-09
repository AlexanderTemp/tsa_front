import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import type { NbaseOperationUsage } from '../../src/dev/contract-checker/core/openapi-contract'
import { readActionContractDeclarations } from './action-contracts'
import { endpointOfCall, isWrapperFile, listBffFiles } from './nbase-operations'

const actionFactories = new Set(['protectedAction', 'publicAction'])

const factoryLabels: Record<string, string> = {
  protectedAction: 'Todas las actions protegidas (protectedAction)',
  publicAction: 'Todas las actions públicas (publicAction)',
}

type Declaration = { action: string | null; file: string; id: string; name: string; references: Set<string> }

const isEntryFile = (file: string) => file === 'server.ts' || file.startsWith('server/middleware/')

function readActionNames(repositoryRoot: string) {
  const directory = path.join(repositoryRoot, 'shared/contracts')
  const names = new Map<string, Map<string, string>>()

  for (const file of readdirSync(directory).filter(entry => entry.endsWith('.contracts.ts'))) {
    const source = readFileSync(path.join(directory, file), 'utf8')
    names.set(`shared/contracts/${file}`, new Map(readActionContractDeclarations(source).map(contract => [contract.key, contract.name])))
  }

  return names
}

function routeName(statement: ts.Statement, sourceFile: ts.SourceFile) {
  if (!ts.isExpressionStatement(statement) || !ts.isCallExpression(statement.expression)) return null
  const {
    arguments: [route],
    expression: callee,
  } = statement.expression
  if (!ts.isPropertyAccessExpression(callee) || !route) return null

  const routePath = ts.isStringLiteralLike(route) ? route.text : route.getText(sourceFile).replace(/^`|`$/g, '')
  return `${callee.name.text.toUpperCase()} ${routePath}`
}

function isPropertyName(node: ts.Identifier) {
  const { parent } = node
  return (ts.isPropertyAccessExpression(parent) && parent.name === node) || (ts.isPropertyAssignment(parent) && parent.name === node)
}

function resolveModule(fromFile: string, specifier: string, files: Set<string>) {
  const resolved = specifier.startsWith('@shared/')
    ? `shared/${specifier.slice('@shared/'.length)}`
    : specifier.startsWith('@server/')
      ? `server/${specifier.slice('@server/'.length)}`
      : specifier.startsWith('.')
        ? path.posix.join(path.posix.dirname(fromFile), specifier)
        : null
  if (!resolved) return null
  const base = path.posix.normalize(resolved)
  return [`${base}.ts`, `${base}/index.ts`].find(candidate => files.has(candidate)) ?? null
}

function actionName(initializer: ts.Expression | undefined, actionGroups: Map<string, Map<string, string>>) {
  if (!initializer || !ts.isCallExpression(initializer) || !ts.isIdentifier(initializer.expression)) return null
  if (!actionFactories.has(initializer.expression.text)) return null

  const [contract] = initializer.arguments
  if (!contract || !ts.isPropertyAccessExpression(contract) || !ts.isIdentifier(contract.expression)) return null
  return actionGroups.get(contract.expression.text)?.get(contract.name.text) ?? contract.name.text
}

export function scanNbaseUsages(repositoryRoot: string): NbaseOperationUsage[] {
  const files = listBffFiles(repositoryRoot).filter(file => !isWrapperFile(file))
  const fileSet = new Set(files)
  const actionNames = readActionNames(repositoryRoot)
  const contractFiles = new Set(actionNames.keys())
  const declarations = new Map<string, Declaration>()
  const imports = new Map<string, Map<string, string>>()
  const calls = new Map<string, Set<string>>()

  for (const file of files) {
    const sourceFile = ts.createSourceFile(file, readFileSync(path.join(repositoryRoot, file), 'utf8'), ts.ScriptTarget.Latest, true)
    const actionGroups = new Map<string, Map<string, string>>()
    for (const statement of sourceFile.statements) {
      if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue
      const target = resolveModule(file, statement.moduleSpecifier.text, contractFiles)
      const group = target ? actionNames.get(target) : undefined
      if (!group) continue
      if (statement.importClause?.name) actionGroups.set(statement.importClause.name.text, group)
      const bindings = statement.importClause?.namedBindings
      if (bindings && ts.isNamedImports(bindings)) {
        for (const element of bindings.elements) actionGroups.set(element.name.text, group)
      }
    }
    const fileImports = new Map<string, string>()
    imports.set(file, fileImports)

    const declare = (name: string, node: ts.Node, action: string | null) => {
      const id = `${file}#${name}`
      const declaration = declarations.get(id) ?? { action, file, id, name, references: new Set<string>() }
      declarations.set(id, declaration)

      const visit = (child: ts.Node) => {
        if (ts.isIdentifier(child) && child.text !== name && !isPropertyName(child)) declaration.references.add(child.text)
        const operation = endpointOfCall(child)
        if (operation) calls.set(operation, new Set([...(calls.get(operation) ?? []), id]))
        ts.forEachChild(child, visit)
      }
      visit(node)
    }

    for (const statement of sourceFile.statements) {
      if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) {
        const target = resolveModule(file, statement.moduleSpecifier.text, fileSet)
        const bindings = statement.importClause?.namedBindings
        if (target && bindings && ts.isNamedImports(bindings)) {
          for (const element of bindings.elements) {
            fileImports.set(element.name.text, `${target}#${(element.propertyName ?? element.name).text}`)
          }
        }
      } else if (ts.isFunctionDeclaration(statement) && statement.name) {
        declare(statement.name.text, statement, null)
      } else if (ts.isVariableStatement(statement)) {
        for (const variable of statement.declarationList.declarations) {
          if (ts.isIdentifier(variable.name)) declare(variable.name.text, variable, actionName(variable.initializer, actionGroups))
        }
      } else {
        declare(routeName(statement, sourceFile) ?? '', statement, null)
      }
    }
  }

  const referrers = new Map<string, Set<string>>()
  for (const declaration of declarations.values()) {
    const fileImports = imports.get(declaration.file)
    for (const reference of declaration.references) {
      const target = declarations.has(`${declaration.file}#${reference}`) ? `${declaration.file}#${reference}` : fileImports?.get(reference)
      if (target && target !== declaration.id) referrers.set(target, new Set([...(referrers.get(target) ?? []), declaration.id]))
    }
  }

  const label = (declaration: Declaration) => (declaration.name ? `${declaration.file} › ${declaration.name}` : declaration.file)

  return [...calls]
    .map(([operation, callers]) => {
      const actions = new Set<string>()
      const entries = new Set<string>()
      const pending = [...callers]
      const visited = new Set<string>()

      while (pending.length > 0) {
        const id = pending.pop() as string
        const declaration = declarations.get(id)
        if (visited.has(id) || !declaration) continue
        visited.add(id)

        const users = referrers.get(id)
        if (declaration.action) actions.add(declaration.action)
        else if (Object.hasOwn(factoryLabels, declaration.name)) entries.add(factoryLabels[declaration.name])
        else if (isEntryFile(declaration.file) || !users) entries.add(label(declaration))
        else pending.push(...users)
      }

      return { actions: [...actions].sort(), entries: [...entries].sort(), operation }
    })
    .sort((left, right) => {
      const [leftMethod, leftPath] = left.operation.split(' ')
      const [rightMethod, rightPath] = right.operation.split(' ')
      return leftPath.localeCompare(rightPath) || leftMethod.localeCompare(rightMethod)
    })
}
