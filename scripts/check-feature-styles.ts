import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { highlightPath, info, success } from './_shared/cli'

const PROJECT_ROOT = process.cwd()
const FEATURES_ROOT = join(PROJECT_ROOT, 'src', 'features')

// La demo es una vitrina y los selectores de tema y estilo dibujan miniaturas con medidas fijas.
const EXCLUDED_PATHS = [
  join(FEATURES_ROOT, 'demo'),
  join(FEATURES_ROOT, 'settings', 'components', 'theme-selector.tsx'),
  join(FEATURES_ROOT, 'settings', 'components', 'style-selector.tsx'),
]

const PIXEL_CLASS_PATTERN = /(?<![\w-])[\w:-]+-\[\d+(?:\.\d+)?px\]/g

function listFiles(directory: string): string[] {
  return readdirSync(directory).flatMap(entry => {
    const entryPath = join(directory, entry)
    if (EXCLUDED_PATHS.includes(entryPath)) return []
    if (statSync(entryPath).isDirectory()) return listFiles(entryPath)
    return entryPath.endsWith('.tsx') ? [entryPath] : []
  })
}

const violations = listFiles(FEATURES_ROOT).flatMap(filePath =>
  readFileSync(filePath, 'utf8')
    .split('\n')
    .flatMap((line, index) => [...line.matchAll(PIXEL_CLASS_PATTERN)].map(match => ({ className: match[0], filePath, line: index + 1 })))
)

if (violations.length === 0) {
  success('Feature style check passed.')
} else {
  info('Feature style check failed: las features usan la escala de Tailwind y los componentes de src/shared/ui, no medidas en píxeles.\n')

  for (const violation of violations) {
    console.error(`${highlightPath(relative(PROJECT_ROOT, violation.filePath))}:${violation.line}  ${violation.className}`)
  }

  console.error('\nVer docs/guides/componentes-de-pagina.md#reglas-de-estilo.')
  process.exitCode = 1
}
