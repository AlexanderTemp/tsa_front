import path from 'node:path'
import ts from 'typescript'
import { type FieldSpec, hasOptions } from '../../../src/dev/form-builder/core/form-spec'
import { stringLiteral } from '../../../src/dev/form-builder/core/source-literals'
import { GeneratorError } from './errors'
import type { GeneratorWorkspace } from './workspace'

function compilerOptions(root: string): ts.CompilerOptions {
  const configPath = path.join(root, 'tsconfig.app.json')
  const config = ts.readConfigFile(configPath, ts.sys.readFile).config
  const parsed = config
    ? ts.parseJsonConfigFileContent(config, { ...ts.sys, readDirectory: () => [] }, root, undefined, configPath)
    : undefined
  return {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    ...parsed?.options,
    noEmit: true,
    skipLibCheck: true,
    strictNullChecks: true,
  }
}

export function validateCrudOptionsProvider(
  workspace: GeneratorWorkspace,
  provider: string,
  fields: FieldSpec[],
  formSources: { path: string; content: string }[]
) {
  const catalogs = new Map<string, boolean>()
  for (const field of fields) {
    if (hasOptions(field) && field.screenOptions) catalogs.set(field.screenOptions.key ?? field.name, field.screenOptions.search === true)
  }
  const requirements = [...catalogs]
  const header = [
    `import loadOptions from ${stringLiteral(`./${provider.slice(0, -'.ts'.length)}`)}`,
    'declare const options: Awaited<ReturnType<typeof loadOptions>>',
    'type KnownCatalog<Actual, Expected> = 0 extends (1 & Actual) ? never : Expected',
  ]
  const checks = requirements.map(([key, search], index) => {
    const value = `options[${stringLiteral(key)}]`
    const expected = search
      ? '{ load: (query: { text: string; parent: string | null }) => Promise<unknown[]>; selected?: unknown[] }'
      : 'unknown[]'
    return `export const catalog${index}: KnownCatalog<typeof ${value}, ${expected}> = ${value}`
  })

  const root = path.resolve(workspace.root)
  const probePath = path.join(root, '__crud-option-types.ts')
  const sources = new Map([...workspace.changes(), ...formSources].map(({ path: file, content }) => [path.resolve(root, file), content]))
  sources.set(probePath, [...header, ...checks].join('\n'))
  const directories = new Set<string>()
  for (const file of sources.keys()) {
    for (let directory = path.dirname(file); directory.startsWith(root + path.sep); directory = path.dirname(directory)) {
      directories.add(directory)
    }
  }

  const options = compilerOptions(root)
  const host = ts.createCompilerHost(options)
  host.getCurrentDirectory = () => root
  host.fileExists = file => sources.has(path.resolve(file)) || ts.sys.fileExists(file)
  host.directoryExists = directory => directories.has(path.resolve(directory)) || ts.sys.directoryExists(directory)
  host.readFile = file => sources.get(path.resolve(file)) ?? ts.sys.readFile(file)
  const program = ts.createProgram([probePath], options, host)
  const probe = program.getSourceFile(probePath)
  if (!probe) throw new GeneratorError(`No se pudo comprobar el proveedor de opciones ${provider}.`)

  const diagnostic = program.getSemanticDiagnostics(probe)[0]
  if (!diagnostic) return
  const line = probe.getLineAndCharacterOfPosition(diagnostic.start ?? 0).line
  const requirement = requirements[line - header.length]
  if (!requirement) {
    throw new GeneratorError(`El proveedor ${provider} debe exportar por defecto una función que devuelva las opciones.`)
  }
  const [key, search] = requirement
  const expected = search ? 'una búsqueda en el servidor con load y selected opcional' : 'una lista de opciones'
  throw new GeneratorError(`El proveedor ${provider} debe devolver ${expected} para «${key}».`)
}
