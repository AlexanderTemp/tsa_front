import { readdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { collectAppIconNames } from '../src/shared/ui/icon/catalog'
import { highlightCommand, highlightValue, info, success, warn } from './_shared/cli'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const repositoryRoot = resolve(__dirname, '..')
const iconifyPackagesDirectory = resolve(repositoryRoot, 'node_modules/@iconify-json')

const usedPrefixes = new Set(collectAppIconNames().map(iconName => iconName.split(':')[0]))

let installedPrefixes: string[] = []

try {
  installedPrefixes = await readdir(iconifyPackagesDirectory)
} catch {
  warn('No installed @iconify-json packages were found.')
  process.exit(0)
}

const unusedPrefixes = installedPrefixes.filter(prefix => !usedPrefixes.has(prefix)).sort()

if (unusedPrefixes.length === 0) {
  success(`No unused ${highlightValue('@iconify-json')} packages found.`)
  process.exit(0)
}

info(`Unused ${highlightValue('@iconify-json')} packages:\n`)
console.log(unusedPrefixes.map(prefix => `  - @iconify-json/${prefix}`).join('\n'))
console.log('\nYou can remove them with:\n')
console.log(highlightCommand(`bun remove ${unusedPrefixes.map(prefix => `@iconify-json/${prefix}`).join(' ')}`))
