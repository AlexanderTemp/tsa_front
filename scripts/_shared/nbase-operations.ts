import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

/** El código escribe las rutas del contrato sin este prefijo porque `BACKEND_BASE_URL` ya lo incluye. */
export const nbaseApiPrefix = '/api/v1'

const endpointArgument = { backendFetch: 0, backendRequest: 0, nbaseRequest: 1 } as const

const wrapperFiles = new Set(['server/utils/backend-client.ts', 'server/utils/nbase-client.ts'])

type NbaseOperationProblem = { file: string; line: number; message: string }

export type NbaseOperationScan = {
  operations: Map<string, string[]>
  problems: NbaseOperationProblem[]
}

export function operationKey(method: string, contractPath: string) {
  return `${method.toUpperCase()} ${contractPath}`
}

function literalProperty(object: ts.ObjectLiteralExpression, name: string) {
  for (const property of object.properties) {
    if (ts.isPropertyAssignment(property) && ts.isIdentifier(property.name) && property.name.text === name) {
      const value = property.initializer
      return ts.isStringLiteral(value) || ts.isNoSubstitutionTemplateLiteral(value) ? value.text : null
    }
  }

  return null
}

export function endpointOfCall(node: ts.Node): string | null | undefined {
  if (!ts.isCallExpression(node) || !ts.isIdentifier(node.expression) || !Object.hasOwn(endpointArgument, node.expression.text)) {
    return undefined
  }

  const argument = node.arguments[endpointArgument[node.expression.text as keyof typeof endpointArgument]]
  const method = argument && ts.isObjectLiteralExpression(argument) ? literalProperty(argument, 'method') : null
  const endpointPath = argument && ts.isObjectLiteralExpression(argument) ? literalProperty(argument, 'path') : null
  return method && endpointPath ? operationKey(method, `${nbaseApiPrefix}${endpointPath}`) : null
}

export const isWrapperFile = (file: string) => wrapperFiles.has(file)

const actionFactories = new Set(['protectedAction', 'publicAction'])

/**
 * Endpoints que llama cada action del archivo en su propio cuerpo (`GET /roles`), sin contar los de sus servicios. La
 * clave es la del contrato: `protectedAction(contracts.loadRoles, …)` → `loadRoles`.
 */
export function scanActionEndpoints(file: string, source: string) {
  const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  const endpoints = new Map<string, string[]>()

  for (const statement of sourceFile.statements) {
    if (!ts.isVariableStatement(statement)) continue

    for (const { initializer } of statement.declarationList.declarations) {
      if (!initializer || !ts.isCallExpression(initializer) || !ts.isIdentifier(initializer.expression)) continue
      const [contract] = initializer.arguments
      if (!actionFactories.has(initializer.expression.text) || !contract || !ts.isPropertyAccessExpression(contract)) continue

      const found: string[] = []
      const visit = (node: ts.Node) => {
        const key = endpointOfCall(node)
        if (key) found.push(key.replace(` ${nbaseApiPrefix}/`, ' /'))
        ts.forEachChild(node, visit)
      }
      visit(initializer)
      endpoints.set(contract.name.text, found)
    }
  }

  return endpoints
}

export function scanSource(file: string, source: string, scan: NbaseOperationScan) {
  if (wrapperFiles.has(file)) return

  const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)

  const visit = (node: ts.Node) => {
    const key = endpointOfCall(node)

    if (key !== undefined && ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      if (key) {
        scan.operations.set(key, [...new Set([...(scan.operations.get(key) ?? []), file])])
      } else {
        scan.problems.push({
          file,
          line: sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1,
          message: `${node.expression.text} debe recibir un objeto con method y path literales para verificar su endpoint contra el contrato.`,
        })
      }
    }

    ts.forEachChild(node, visit)
  }

  visit(sourceFile)
}

function listServerFiles(repositoryRoot: string, directory: string): string[] {
  return readdirSync(path.join(repositoryRoot, directory), { withFileTypes: true }).flatMap(entry => {
    const relativePath = `${directory}/${entry.name}`
    if (entry.isDirectory()) return relativePath === 'server/generated' ? [] : listServerFiles(repositoryRoot, relativePath)
    return entry.name.endsWith('.ts') ? [relativePath] : []
  })
}

export function listBffFiles(repositoryRoot: string) {
  return ['server.ts', ...listServerFiles(repositoryRoot, 'server')]
}

export function scanNbaseOperations(repositoryRoot: string): NbaseOperationScan {
  const scan: NbaseOperationScan = { operations: new Map(), problems: [] }

  for (const file of listBffFiles(repositoryRoot)) {
    scanSource(file, readFileSync(path.join(repositoryRoot, file), 'utf8'), scan)
  }

  return scan
}

export function readUsedNbaseOperations(repositoryRoot: string) {
  const { operations, problems } = scanNbaseOperations(repositoryRoot)

  if (problems.length > 0) {
    throw new Error(problems.map(problem => `${problem.file}:${problem.line}: ${problem.message}`).join('\n'))
  }

  return new Set(operations.keys())
}
