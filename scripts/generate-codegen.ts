import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createActionContractRegistry } from '../shared/core/action-contract'
import { highlightPath, success } from './_shared/cli'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const repositoryRoot = path.resolve(__dirname, '..')

type GeneratedModule = {
  outputFile: string
  content: string
}

function collectFiles(directory: string, matcher: (filePath: string) => boolean): string[] {
  if (!statSync(directory, { throwIfNoEntry: false })?.isDirectory()) {
    return []
  }

  const entries = readdirSync(directory, { withFileTypes: true })
  const results: string[] = []

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name)

    if (entry.isDirectory()) {
      results.push(...collectFiles(entryPath, matcher))
      continue
    }

    if (matcher(entryPath)) {
      results.push(entryPath)
    }
  }

  return results.sort()
}

function normalizeImportPath(fromFile: string, targetFile: string) {
  const relativePath = path.relative(path.dirname(fromFile), targetFile)
  const withoutExtension = relativePath.replace(/\.[^.]+$/, '')
  const normalized = withoutExtension.split(path.sep).join('/')
  return normalized.startsWith('.') ? normalized : `./${normalized}`
}

function createHeader() {
  return ['// Archivo generado automáticamente por scripts/generate-codegen.ts', '// NO EDITAR MANUALMENTE', ''].join('\n')
}

function createActionContractsModule(contractFiles: string[]): GeneratedModule {
  const outputFile = path.join(repositoryRoot, 'shared/generated/action-contracts.generated.ts')
  const imports = contractFiles.map((filePath, index) => {
    const importPath = normalizeImportPath(outputFile, filePath)
    return `import contracts${index} from '${importPath}'`
  })

  const groups = contractFiles.map((_filePath, index) => `  contracts${index},`).join('\n')
  const content = [
    createHeader(),
    ...imports,
    "import { createActionContractRegistry } from '../core/action-contract'",
    '',
    'export const actionContracts = createActionContractRegistry(',
    groups,
    ')',
    '',
  ]
    .filter(Boolean)
    .join('\n')

  return {
    outputFile,
    content,
  }
}

function createFeatureManifestModule(manifestFiles: string[]): GeneratedModule {
  const outputFile = path.join(repositoryRoot, 'src/app/generated/feature-manifests.generated.ts')
  const imports = manifestFiles.map((filePath, index) => {
    const importPath = normalizeImportPath(outputFile, filePath)
    return `import manifest${index} from '${importPath}'`
  })

  const manifests = manifestFiles.length > 0 ? manifestFiles.map((_filePath, index) => `  manifest${index},`).join('\n') : ''
  const content = [
    createHeader(),
    ...imports,
    "import type { FeatureManifest } from '../router/feature-manifest'",
    '',
    'export const featureManifests = [',
    manifests,
    '] as const satisfies ReadonlyArray<FeatureManifest>',
    '',
  ]
    .filter(Boolean)
    .join('\n')

  return {
    outputFile,
    content,
  }
}

function createFeatureModalsModule(modalFiles: string[]): GeneratedModule {
  const outputFile = path.join(repositoryRoot, 'src/app/generated/feature-modals.generated.ts')
  const modalEntries = modalFiles.map(filePath => {
    const modalSource = readFileSync(filePath, 'utf8')
    const modalKeyMatch = modalSource.match(/key:\s*['"]([^'"]+)['"]/)

    if (!modalKeyMatch) {
      throw new Error(`No se pudo resolver la key del modal en ${path.relative(repositoryRoot, filePath)}`)
    }

    return {
      importPath: normalizeImportPath(outputFile, filePath),
      key: modalKeyMatch[1],
    }
  })

  const modalAssignments =
    modalEntries.length > 0
      ? modalEntries
          .map(
            modalEntry =>
              `  '${modalEntry.key}': async () => (await import('${modalEntry.importPath}')).default as AnyFeatureModalDefinition,`
          )
          .join('\n')
      : ''
  const content = [
    createHeader(),
    modalEntries.length > 0
      ? "import type { AnyFeatureModalDefinition, FeatureModalLoaderRegistry } from '../modal/feature-modal'"
      : "import type { FeatureModalLoaderRegistry } from '../modal/feature-modal'",
    '',
    'export const featureModalLoaders = {',
    modalAssignments,
    '} as const satisfies FeatureModalLoaderRegistry',
    '',
  ]
    .filter(Boolean)
    .join('\n')

  return {
    outputFile,
    content,
  }
}

function createServerActionsModule(serverActionFiles: string[]): GeneratedModule {
  const outputFile = path.join(repositoryRoot, 'server/generated/server-actions.generated.ts')
  const imports = serverActionFiles.map((filePath, index) => {
    const importPath = normalizeImportPath(outputFile, filePath)
    return `import actionGroup${index} from '${importPath}'`
  })

  const spreads = serverActionFiles.length > 0 ? serverActionFiles.map((_filePath, index) => `  ...actionGroup${index},`).join('\n') : ''
  const content = [createHeader(), ...imports, '', 'export const serverActions = {', spreads, '} as const', ''].filter(Boolean).join('\n')

  return {
    outputFile,
    content,
  }
}

function createFileActionsModule(names: string[]): GeneratedModule {
  return {
    outputFile: path.join(repositoryRoot, 'shared/generated/file-actions.generated.ts'),
    content: `${createHeader()}\nexport const fileActionNames: ReadonlySet<string> = new Set(${JSON.stringify(names.sort())})\n`,
  }
}

function writeGeneratedFile({ outputFile, content }: GeneratedModule) {
  mkdirSync(path.dirname(outputFile), { recursive: true })
  writeFileSync(outputFile, content, 'utf8')
  success(`Generated ${highlightPath(path.relative(repositoryRoot, outputFile))}`)
}

const contractFiles = collectFiles(path.join(repositoryRoot, 'shared/contracts'), filePath => filePath.endsWith('.contracts.ts'))
const manifestFiles = collectFiles(path.join(repositoryRoot, 'src/features'), filePath =>
  /\/manifest\.tsx?$/.test(filePath.split(path.sep).join('/'))
)
const modalFiles = collectFiles(path.join(repositoryRoot, 'src/features'), filePath =>
  /\.modal\.tsx?$/.test(filePath.split(path.sep).join('/'))
)
const serverActionFiles = collectFiles(path.join(repositoryRoot, 'server/actions'), filePath => filePath.endsWith('.actions.ts'))

const contractGroups = await Promise.all(contractFiles.map(async filePath => (await import(pathToFileURL(filePath).href)).default))
const actionContracts = createActionContractRegistry(...contractGroups)

const generatedModules = [
  createActionContractsModule(contractFiles),
  createFeatureManifestModule(manifestFiles),
  createFeatureModalsModule(modalFiles),
  createServerActionsModule(serverActionFiles),
  createFileActionsModule(
    Object.values(actionContracts)
      .filter(contract => contract.responseType === 'file')
      .map(contract => contract.name)
  ),
]

for (const generatedModule of generatedModules) {
  writeGeneratedFile(generatedModule)
}

execFileSync('bunx', ['biome', 'check', '--write', ...generatedModules.map(module => module.outputFile)], {
  cwd: repositoryRoot,
  stdio: 'inherit',
})
