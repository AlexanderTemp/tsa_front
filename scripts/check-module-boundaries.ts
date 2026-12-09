import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, extname, join, normalize, relative, resolve } from 'node:path'
import ts from 'typescript'
import { highlightPath, info, success } from './_shared/cli'

const PROJECT_ROOT = process.cwd()
const SRC_ROOT = join(PROJECT_ROOT, 'src')
const SERVER_ROOT = join(PROJECT_ROOT, 'server')
const SHARED_ROOT = join(PROJECT_ROOT, 'shared')
const ROOT_SERVER_FILE = join(PROJECT_ROOT, 'server.ts')

const SOURCE_EXTENSIONS = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs', '.d.ts'] as const

type ModuleZone = 'client' | 'server' | 'shared' | 'external'

type Violation = {
  column: number
  filePath: string
  line: number
  message: string
  specifier: string
}

function walkDirectory(directory: string, results: string[]) {
  for (const entry of readdirSync(directory)) {
    const entryPath = join(directory, entry)
    const stats = statSync(entryPath)

    if (stats.isDirectory()) {
      walkDirectory(entryPath, results)
      continue
    }

    const extension = extname(entryPath)

    if (SOURCE_EXTENSIONS.includes(extension as (typeof SOURCE_EXTENSIONS)[number])) {
      results.push(entryPath)
    }
  }
}

function isInside(directory: string, filePath: string) {
  return filePath === directory || filePath.startsWith(`${directory}/`)
}

function getFileZone(filePath: string): ModuleZone {
  const normalizedPath = normalize(filePath)

  if (normalizedPath === ROOT_SERVER_FILE || isInside(SERVER_ROOT, normalizedPath)) {
    return 'server'
  }

  if (isInside(SRC_ROOT, normalizedPath)) {
    return 'client'
  }

  if (isInside(SHARED_ROOT, normalizedPath)) {
    return 'shared'
  }

  return 'external'
}

function resolveRelativeSpecifier(fromFile: string, specifier: string) {
  const basePath = resolve(dirname(fromFile), specifier)
  const candidates = [
    basePath,
    ...SOURCE_EXTENSIONS.map(extension => `${basePath}${extension}`),
    ...SOURCE_EXTENSIONS.map(extension => join(basePath, `index${extension}`)),
  ]

  const resolvedPath = candidates.find(candidate => existsSync(candidate))

  return resolvedPath ? normalize(resolvedPath) : normalize(basePath)
}

function createViolation(sourceFile: ts.SourceFile, node: ts.Node, filePath: string, specifier: string, message: string): Violation {
  const position = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile))

  return {
    column: position.character + 1,
    filePath,
    line: position.line + 1,
    message,
    specifier,
  }
}

function inspectSpecifier(sourceFile: ts.SourceFile, filePath: string, node: ts.Node, specifier: string): Violation[] {
  const originZone = getFileZone(filePath)

  if (originZone === 'external') {
    return []
  }

  if (originZone === 'shared') {
    if (specifier.startsWith('@shared/')) {
      return [
        createViolation(
          sourceFile,
          node,
          filePath,
          specifier,
          'Files inside shared/ must use relative imports to other shared modules instead of the @shared alias.'
        ),
      ]
    }

    if (specifier.startsWith('@/')) {
      return [createViolation(sourceFile, node, filePath, specifier, 'Files inside shared/ cannot import client modules from src/.')]
    }

    if (specifier.startsWith('@server/')) {
      return [createViolation(sourceFile, node, filePath, specifier, 'Files inside shared/ cannot import server modules from server/.')]
    }
  }

  if (originZone === 'client' && specifier.startsWith('@server/')) {
    return [
      createViolation(
        sourceFile,
        node,
        filePath,
        specifier,
        'Client files under src/ cannot import server modules. Move shared code to shared/.'
      ),
    ]
  }

  if (originZone === 'server' && specifier.startsWith('@/')) {
    return [
      createViolation(
        sourceFile,
        node,
        filePath,
        specifier,
        'Server files cannot import client modules from src/. Move shared code to shared/.'
      ),
    ]
  }

  if (!specifier.startsWith('.')) {
    return []
  }

  const resolvedPath = resolveRelativeSpecifier(filePath, specifier)
  const targetZone = getFileZone(resolvedPath)

  if (originZone === 'client' && targetZone === 'server') {
    return [
      createViolation(sourceFile, node, filePath, specifier, 'Client files under src/ cannot import server modules via relative paths.'),
    ]
  }

  if (originZone === 'server' && targetZone === 'client') {
    return [
      createViolation(sourceFile, node, filePath, specifier, 'Server files cannot import client modules from src/ via relative paths.'),
    ]
  }

  if (originZone === 'shared' && targetZone === 'client') {
    return [
      createViolation(
        sourceFile,
        node,
        filePath,
        specifier,
        'Files inside shared/ cannot import client modules from src/ via relative paths.'
      ),
    ]
  }

  if (originZone === 'shared' && targetZone === 'server') {
    return [
      createViolation(
        sourceFile,
        node,
        filePath,
        specifier,
        'Files inside shared/ cannot import server modules from server/ via relative paths.'
      ),
    ]
  }

  return []
}

function inspectFile(filePath: string): Violation[] {
  const sourceText = readFileSync(filePath, 'utf8')
  const sourceFile = ts.createSourceFile(
    filePath,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    filePath.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  )
  const violations: Violation[] = []

  function visit(node: ts.Node) {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      violations.push(...inspectSpecifier(sourceFile, filePath, node.moduleSpecifier, node.moduleSpecifier.text))
    }

    if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      violations.push(...inspectSpecifier(sourceFile, filePath, node.moduleSpecifier, node.moduleSpecifier.text))
    }

    if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments.length > 0 &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      violations.push(...inspectSpecifier(sourceFile, filePath, node.arguments[0], node.arguments[0].text))
    }

    ts.forEachChild(node, visit)
  }

  visit(sourceFile)

  return violations
}

function main() {
  const files: string[] = [ROOT_SERVER_FILE]

  walkDirectory(SRC_ROOT, files)
  walkDirectory(SERVER_ROOT, files)
  walkDirectory(SHARED_ROOT, files)

  const violations = files.flatMap(filePath => inspectFile(filePath))

  if (violations.length === 0) {
    success('Module boundary check passed.')
    return
  }

  info('Module boundary check failed.\n')

  for (const violation of violations) {
    const relativePath = relative(PROJECT_ROOT, violation.filePath)
    console.error(`${highlightPath(relativePath)}:${violation.line}:${violation.column}`)
    console.error(`  Invalid import "${violation.specifier}".`)
    console.error(`  ${violation.message}\n`)
  }

  process.exitCode = 1
}

main()
