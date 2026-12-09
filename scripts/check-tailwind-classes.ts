import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, relative } from 'node:path'
import { __unstable__loadDesignSystem as loadDesignSystem } from '@tailwindcss/node'
import { Scanner } from '@tailwindcss/oxide'
import ts from 'typescript'
import { highlightCommand, highlightPath, info, success } from './_shared/cli'

const PROJECT_ROOT = process.cwd()
const ENTRY_CSS = join(PROJECT_ROOT, 'src', 'styles', 'globals.css')
const SOURCES = '{src,shared,scripts}/**/*.{ts,tsx}'
// Tamaño de fuente raíz que usa por defecto la extensión de Tailwind para VS Code al sugerir la forma canónica.
const ROOT_FONT_SIZE = 16

const shouldWrite = process.argv.includes('--write')

type Fix = { candidate: string; canonical: string; position: number }

const designSystem = await loadDesignSystem(readFileSync(ENTRY_CSS, 'utf8'), { base: dirname(ENTRY_CSS) })
const canonicalCache = new Map<string, string | null>()

// Los radios del tema escalan con `--radius`, que cambia en cada estilo visual: un radio fijo no equivale a uno del tema.
function dependsOnStyleRadius(className: string) {
  return designSystem.candidatesToCss([className])[0]?.includes('var(--radius') ?? false
}

function canonicalOf(candidate: string) {
  if (!canonicalCache.has(candidate)) {
    const [canonical] =
      designSystem.parseCandidate(candidate).length > 0 ? designSystem.canonicalizeCandidates([candidate], { rem: ROOT_FONT_SIZE }) : []
    const shouldNormalize = canonical && canonical !== candidate && (dependsOnStyleRadius(candidate) || !dependsOnStyleRadius(canonical))
    canonicalCache.set(candidate, shouldNormalize ? canonical : null)
  }
  return canonicalCache.get(candidate) ?? null
}

// Las cadenas de datos y las plantillas de generadores no son clases.
function classRanges(filePath: string, content: string) {
  const kind = filePath.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  const source = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, false, kind)
  const ranges: Array<[number, number]> = []
  const addRange = (node: ts.Node) => ranges.push([node.getStart(source), node.end])

  function collectValue(node: ts.Node | undefined): void {
    if (!node) return
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      addRange(node)
    } else if (ts.isTemplateExpression(node)) {
      addRange(node.head)
      for (const span of node.templateSpans) addRange(span.literal)
    } else if (ts.isJsxExpression(node)) {
      collectValue(node.expression)
    } else if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) {
      collectValue(node.expression)
    } else if (ts.isConditionalExpression(node)) {
      collectValue(node.whenTrue)
      collectValue(node.whenFalse)
    } else if (ts.isBinaryExpression(node)) {
      if (node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) collectValue(node.right)
      if (node.operatorToken.kind === ts.SyntaxKind.BarBarToken || node.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken) {
        collectValue(node.left)
        collectValue(node.right)
      }
    }
  }

  function collectMap(node: ts.Node | undefined): void {
    if (node && ts.isJsxExpression(node)) node = node.expression
    if (!node || !ts.isObjectLiteralExpression(node)) return
    for (const property of node.properties) {
      if (ts.isPropertyAssignment(property)) collectValue(property.initializer)
    }
  }

  const visit = (node: ts.Node) => {
    if (ts.isJsxAttribute(node) || ts.isPropertyAssignment(node)) {
      const name = node.name
      const key = ts.isIdentifier(name) || ts.isStringLiteral(name) ? name.text : undefined
      if (key === 'className' || key?.endsWith('ClassName')) collectValue(node.initializer)
      if (key === 'classNames') collectMap(node.initializer)
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return ranges
}

function findFixes(scanner: Scanner, filePath: string, content: string) {
  const candidates = scanner
    .getCandidatesWithPositions({ content, extension: extname(filePath).slice(1) })
    .flatMap(({ candidate, position }) => {
      const canonical = canonicalOf(candidate)
      return canonical ? [{ candidate, canonical, position }] : []
    })
  if (candidates.length === 0) return []

  const ranges = classRanges(filePath, content)
  const fixes = candidates
    .filter(({ position }) => ranges.some(([start, end]) => position > start && position < end))
    .sort((a, b) => a.position - b.position || b.candidate.length - a.candidate.length)

  return fixes.filter((fix, index) => index === 0 || fix.position >= fixes[index - 1].position + fixes[index - 1].candidate.length)
}

function applyFixes(content: string, fixes: Fix[]) {
  return fixes.reduceRight(
    (result, fix) => result.slice(0, fix.position) + fix.canonical + result.slice(fix.position + fix.candidate.length),
    content
  )
}

const scanner = new Scanner({ sources: [{ base: PROJECT_ROOT, pattern: SOURCES, negated: false }] })
const findings: string[] = []

for (const filePath of scanner.files) {
  const content = readFileSync(filePath, 'utf8')
  const fixes = findFixes(scanner, filePath, content)
  if (fixes.length === 0) continue

  if (shouldWrite) writeFileSync(filePath, applyFixes(content, fixes))

  for (const fix of fixes) {
    const line = content.slice(0, fix.position).split('\n').length
    findings.push(`${highlightPath(relative(PROJECT_ROOT, filePath))}:${line}  ${fix.candidate} → ${fix.canonical}`)
  }
}

if (findings.length === 0) {
  success('Tailwind class check passed.')
} else if (shouldWrite) {
  const rewritten = findings.length === 1 ? '1 clase reescrita' : `${findings.length} clases reescritas`
  success(`Tailwind class check: ${rewritten} en su forma canónica.`)
} else {
  info('Tailwind class check failed: estas clases tienen una forma canónica en Tailwind CSS 4 según el tema configurado.\n')
  for (const finding of findings) console.error(finding)
  console.error(`\nEjecutar ${highlightCommand('bun run check:tailwind --write')} para aplicarlas.`)
  process.exitCode = 1
}
