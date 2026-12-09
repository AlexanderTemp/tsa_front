import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { appIcons } from '../src/shared/ui/icon/catalog'
import { highlightCommand, highlightPath, info, success, warn } from './_shared/cli'

const demoPaths = ['src/features/demo', 'server/actions/demo', 'shared/contracts/demo.contracts.ts', 'shared/schemas/demo']

const catalogPath = 'src/shared/ui/icon/catalog.ts'

const existing = demoPaths.filter(path => existsSync(path))

if (existing.length === 0) {
  warn('Las pantallas de ejemplo ya fueron eliminadas.')
  process.exit(0)
}

const demoOnlyIcons = findDemoOnlyIcons()

for (const path of existing) {
  await rm(path, { force: true, recursive: true })
  info(`Eliminado ${highlightPath(path)}`)
}

if (demoOnlyIcons.length > 0) {
  await removeCatalogEntries(demoOnlyIcons)
  info(`Íconos eliminados del catálogo: ${demoOnlyIcons.join(', ')}`)
}

for (const script of ['generate:codegen', 'generate:icons']) {
  const result = spawnSync('bun', ['run', script], { stdio: 'inherit' })

  if (result.status !== 0) {
    process.exit(result.status ?? 1)
  }
}

success(`Ejemplos eliminados. Verificar el proyecto con ${highlightCommand('bun run lint')}.`)

/** Las pruebas (`tests`) y las plantillas de los generadores (`scripts`) cuentan como uso para no quitar del catálogo íconos que necesitan. */
function findDemoOnlyIcons() {
  const sources = ['src', 'tests', 'scripts'].flatMap(listSourceFiles).filter(file => file !== catalogPath)
  const demoSources = sources.filter(file => file.startsWith('src/features/demo/'))
  const otherSources = sources.filter(file => !file.startsWith('src/features/demo/'))
  const readAll = (files: string[]) => files.map(file => readFileSync(file, 'utf8')).join('\n')
  const demoText = readAll(demoSources)
  const otherText = readAll(otherSources)

  return Object.entries(appIcons).flatMap(([group, entries]) =>
    Object.entries(entries)
      .filter(([key, value]) => {
        const reference = new RegExp(`appIcons\\.${group}\\.${key}(?![\\w$])|'${value}'`)
        return reference.test(demoText) && !reference.test(otherText)
      })
      .map(([key]) => `${group}.${key}`)
  )
}

async function removeCatalogEntries(iconPaths: string[]) {
  const toRemove = new Set(iconPaths)
  const lines = (await readFile(catalogPath, 'utf8')).split('\n')
  let group = ''

  const kept = lines.filter(line => {
    const groupMatch = line.match(/^ {2}(\w+): \{$/)

    if (groupMatch?.[1]) {
      group = groupMatch[1]
      return true
    }

    const entryMatch = line.match(/^ {4}(\w+): '[^']+',$/)
    return !(entryMatch && toRemove.has(`${group}.${entryMatch[1]}`))
  })

  await writeFile(catalogPath, kept.join('\n'), 'utf8')
}

function listSourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap(entry => {
    const path = join(directory, entry)

    if (statSync(path).isDirectory()) {
      return listSourceFiles(path)
    }

    return /\.(ts|tsx)$/.test(entry) ? [path] : []
  })
}
