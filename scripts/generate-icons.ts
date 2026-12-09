import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { IconifyJSON } from '@iconify/types'
import { getIcons, minifyIconSet } from '@iconify/utils'
import { collectAppIconNames } from '../src/shared/ui/icon/catalog'
import { fail, highlightCommand, highlightPath, highlightValue, success } from './_shared/cli'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const repositoryRoot = resolve(__dirname, '..')
const outputFile = resolve(repositoryRoot, 'src/shared/ui/icon/iconify-bundle.json')

function parseIconName(fullName: string) {
  const [prefix, name, ...rest] = fullName.split(':')

  if (!prefix || !name || rest.length > 0) {
    fail(`Invalid icon reference "${fullName}". Use the format "prefix:name".`)
  }

  return { prefix, name }
}

function hasIconEntry(iconSet: IconifyJSON, iconName: string) {
  return Boolean(iconSet.icons?.[iconName] || iconSet.aliases?.[iconName])
}

const requestedIcons = collectAppIconNames()
const iconsByPrefix = new Map<string, Set<string>>()

for (const fullName of requestedIcons) {
  const { prefix, name } = parseIconName(fullName)
  const prefixEntries = iconsByPrefix.get(prefix) || new Set<string>()

  prefixEntries.add(name)
  iconsByPrefix.set(prefix, prefixEntries)
}

const collections = await Promise.all(
  [...iconsByPrefix.entries()].map(async ([prefix, namesSet]) => {
    const iconNames = [...namesSet].sort()

    let fullSet: IconifyJSON

    try {
      const importedModule = await import(`@iconify-json/${prefix}/icons.json`)
      fullSet = importedModule.default as IconifyJSON
    } catch (error) {
      if (error instanceof Error) {
        fail(`Missing icon pack "@iconify-json/${prefix}". Install it with: ${highlightCommand(`bun add -d @iconify-json/${prefix}`)}`)
      }

      throw error
    }

    const missingIcons = iconNames.filter(iconName => !hasIconEntry(fullSet, iconName))

    if (missingIcons.length > 0) {
      fail(`The icon pack "${prefix}" does not contain: ${missingIcons.join(', ')}`)
    }

    const subset = getIcons(fullSet, iconNames) as IconifyJSON

    minifyIconSet(subset)
    delete subset.lastModified

    return subset
  })
)

await mkdir(dirname(outputFile), { recursive: true })
await writeFile(outputFile, `${JSON.stringify(collections, null, 2)}\n`, 'utf8')

success(
  `Generated ${highlightValue(String(collections.length))} icon collection(s) in ${highlightPath(
    outputFile.replace(`${repositoryRoot}/`, '')
  )}`
)
