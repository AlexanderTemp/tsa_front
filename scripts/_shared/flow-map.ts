import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import type { FlowEdge, FlowGraph, FlowNode, FlowRoute } from '../../src/dev/flow-map/core/flow-graph'
import { emitUsageSnippet } from '../../src/dev/form-builder/core/emit-component'
import { getFormNames } from '../../src/dev/form-builder/core/naming'
import { type ActionHelperFactory, actionUsage, componentUsage, modalUsage } from './component-usage'
import { crudTableFiles, crudTableReport, listCrudTables } from './crud-table-sync'
import { listFormActions, listFormSpecs, readFormSpec } from './form-builder-files'
import { formContractReport } from './form-compatibility'
import { nbaseApiPrefix } from './nbase-operations'
import { scanNbaseUsages } from './nbase-usages'

type ImportEntry = { names: string[]; target: string }

const sourceExtensions = ['.tsx', '.ts']
const importPattern = /^import\s+(type\s+)?([\s\S]*?)\s+from\s+'([^']+)'/gm
const actionHelperPattern = /export const (\w+) = create(Server|TableFetch|NbaseListFetch|TableMutation)Action\(\s*'([^']+)'/g

/** Helpers de `lib/<feature>.actions.ts`; `createNbaseListFetchAction` también carga una tabla. */
export function readActionHelpers(source: string) {
  return [...source.matchAll(actionHelperPattern)].map(([, helper = '', factory = '', name = '']) => ({
    factory: (factory === 'NbaseListFetch' ? 'TableFetch' : factory) as ActionHelperFactory,
    helper,
    name,
  }))
}

function listSourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const absolute = path.join(directory, entry.name)
    if (entry.isDirectory()) return listSourceFiles(absolute)
    return sourceExtensions.some(extension => entry.name.endsWith(extension)) ? [absolute] : []
  })
}

function resolveModule(repositoryRoot: string, file: string, specifier: string, known: ReadonlySet<string>) {
  const base = specifier.startsWith('.')
    ? path.resolve(path.dirname(file), specifier)
    : specifier.startsWith('@/features/')
      ? path.join(repositoryRoot, 'src', specifier.slice(2))
      : null
  if (!base) return null

  const candidates = [
    base,
    ...sourceExtensions.map(extension => `${base}${extension}`),
    ...sourceExtensions.map(extension => path.join(base, `index${extension}`)),
  ]
  return candidates.find(candidate => known.has(candidate)) ?? null
}

function readImports(repositoryRoot: string, file: string, source: string, known: ReadonlySet<string>): ImportEntry[] {
  return [...source.matchAll(importPattern)].flatMap(([, typeOnly, clause = '', specifier = '']) => {
    const target = typeOnly ? null : resolveModule(repositoryRoot, file, specifier, known)
    if (!target) return []

    const names = (clause.match(/\{([^}]*)\}/)?.[1] ?? '')
      .split(',')
      .map(part => part.trim())
      .filter(part => part && !part.startsWith('type '))
      .map(part => part.split(/\s+as\s+/)[0] ?? part)
    return [{ names, target }]
  })
}

/**
 * Título legible de un modal a partir del `title` de `defineFeatureModal`: sus textos literales, con "…" donde usa un
 * valor (`` `Editar rol ${name}` `` → "Editar rol …"). Sin textos literales, por ejemplo si lo arma una función, no hay título.
 */
export function modalTitle(file: string, source: string) {
  const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, false, ts.ScriptKind.TSX)
  let title: ts.Expression | undefined

  const findTitle = (node: ts.Node) => {
    if (title) return
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'defineFeatureModal') {
      const options = node.arguments[0]
      const property =
        options && ts.isObjectLiteralExpression(options)
          ? options.properties.find(
              (candidate): candidate is ts.PropertyAssignment =>
                ts.isPropertyAssignment(candidate) && ts.isIdentifier(candidate.name) && candidate.name.text === 'title'
            )
          : undefined
      title = property?.initializer
      return
    }
    ts.forEachChild(node, findTitle)
  }
  findTitle(sourceFile)

  const texts: string[] = []
  const collect = (node: ts.Node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) texts.push(node.text)
    else if (ts.isTemplateExpression(node)) texts.push(node.head.text + node.templateSpans.map(span => `…${span.literal.text}`).join(''))
    else ts.forEachChild(node, collect)
  }
  if (title) collect(title)

  const unique = [...new Set(texts.map(text => text.trim()).filter(Boolean))]
  return unique.length > 0 ? unique.join(' / ') : undefined
}

/**
 * Componente que recibe cada nombre del archivo solo dentro de su prop `submitAction`, como el helper de la action en
 * `<RoleForm submitAction={values => saveRoleAction(values)} />`. Un nombre que también se usa fuera de esa prop no se
 * incluye.
 */
export function submitActionReceivers(file: string, source: string) {
  const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const uses = new Map<string, number>()
  const received = new Map<string, { component: string; uses: number }>()

  const visit = (node: ts.Node, component: string | null) => {
    let receiver = component
    if (ts.isJsxAttribute(node) && node.name.getText(sourceFile) === 'submitAction') {
      const element = node.parent.parent
      receiver = ts.isIdentifier(element.tagName) ? element.tagName.text : null
    }

    if (ts.isIdentifier(node) && !ts.isImportSpecifier(node.parent) && !ts.isJsxAttribute(node.parent)) {
      uses.set(node.text, (uses.get(node.text) ?? 0) + 1)
      const current = received.get(node.text)
      if (receiver && (!current || current.component === receiver)) {
        received.set(node.text, { component: receiver, uses: (current?.uses ?? 0) + 1 })
      }
    }
    ts.forEachChild(node, child => visit(child, receiver))
  }
  visit(sourceFile, null)

  return new Map([...received].flatMap(([name, { component, uses: count }]) => (uses.get(name) === count ? [[name, component]] : [])))
}

const featureOf = (relativePath: string) => relativePath.match(/^src\/features\/([^/]+)\//)?.[1]

/**
 * Grafo del flujo de la aplicación, armado a partir del código: pantallas, las tablas, modales y formularios que usan,
 * las actions que llaman y los endpoints de NBase que esas actions consultan. Los componentes intermedios (secciones,
 * hooks) no son nodos: sus conexiones se atribuyen al nodo que los usa.
 */
export function buildFlowGraph(repositoryRoot: string, routes: FlowRoute[]): FlowGraph {
  const featuresDirectory = path.join(repositoryRoot, 'src/features')
  const files = listSourceFiles(featuresDirectory)
  const known = new Set(files)
  const sources = new Map(files.map(file => [file, readFileSync(file, 'utf8')]))
  const relative = (file: string) => path.relative(repositoryRoot, file).split(path.sep).join('/')
  const nodes = new Map<string, FlowNode>()
  const nodeFiles = new Map<string, string>()

  const addFileNode = (file: string, node: Omit<FlowNode, 'feature' | 'file' | 'id'>) => {
    const id = `file:${relative(file)}`
    const existing = nodes.get(id)
    if (existing) {
      existing.routes = [...(existing.routes ?? []), ...(node.routes ?? [])]
      return
    }
    nodes.set(id, { ...node, feature: featureOf(relative(file)), file: relative(file), id })
    nodeFiles.set(file, id)
  }

  const unresolvedRoutes: FlowRoute[] = []
  for (const route of routes) {
    const exportPattern = new RegExp(`export (?:async )?(?:function|const) ${route.component}\\b`)
    const file = files.find(
      candidate => candidate.startsWith(path.join(featuresDirectory, route.feature)) && exportPattern.test(sources.get(candidate) ?? '')
    )
    if (!file) {
      unresolvedRoutes.push(route)
      continue
    }
    addFileNode(file, { kind: 'page', label: route.title, routes: [{ path: route.path, title: route.title }], sublabel: route.path })
  }

  const generatedForms = new Map(
    listFormSpecs(repositoryRoot).flatMap(({ feature, name }) => {
      try {
        const spec = readFormSpec(repositoryRoot, feature, name)
        return [[path.join(repositoryRoot, getFormNames(spec).paths.component), { feature, name, spec }] as const]
      } catch {
        return []
      }
    })
  )

  const contractTargets = new Map(formContractReport(repositoryRoot).map(report => [`${report.feature}/${report.name}`, report.targets]))
  const crudTables = new Map(listCrudTables(repositoryRoot).map(key => [crudTableFiles(key).table, key]))
  const tableReports = new Map(crudTableReport(repositoryRoot).map(report => [report.table, report]))

  for (const file of files) {
    const source = sources.get(file) ?? ''
    const component = source.match(/export function (\w+)/)?.[1] ?? path.basename(file)
    const form = generatedForms.get(file)

    if (/\/components\/[^/]+-table\.tsx$/.test(file)) {
      const label = source.match(/ariaLabel="([^"]+)"/)?.[1]
      const report = tableReports.get(relative(file))
      addFileNode(file, {
        contractTargets: report ? [{ label: report.endpoint, result: { notes: report.notes, status: 'warning' } }] : undefined,
        crudTable: crudTables.get(relative(file)),
        kind: 'table',
        label: label ?? component,
        sublabel: label ? component : undefined,
        usage: componentUsage(relative(file), source, component),
      })
    } else if (/\/modals\/[^/]+\.modal\.tsx?$/.test(file)) {
      const key = source.match(/key:\s*'([^']+)'/)?.[1]
      const title = modalTitle(relative(file), source)
      addFileNode(file, {
        kind: 'modal',
        label: title ?? key ?? component,
        sublabel: title ? key : undefined,
        usage: modalUsage(relative(file), source),
      })
    } else if (form || /\/components\/[^/]+-form\.tsx$/.test(file)) {
      addFileNode(file, {
        contractTargets: form ? contractTargets.get(`${form.feature}/${form.name}`) : undefined,
        form: form ? { feature: form.feature, name: form.name } : undefined,
        kind: 'form',
        label: form?.spec.title ?? component,
        sublabel: component,
        usage: form ? emitUsageSnippet(form.spec) : componentUsage(relative(file), source, component),
      })
    }
  }

  const actionHelpers = new Map<string, Map<string, string>>()
  const helperFactories = new Map<string, ActionHelperFactory>()
  for (const file of files.filter(candidate => /\/lib\/[^/]+\.actions\.ts$/.test(candidate))) {
    const helpers = readActionHelpers(sources.get(file) ?? '')
    actionHelpers.set(file, new Map(helpers.map(({ helper, name }) => [helper, name])))
    for (const { factory, helper } of helpers) helperFactories.set(`${file}:${helper}`, factory)
  }

  const imports = new Map(files.map(file => [file, readImports(repositoryRoot, file, sources.get(file) ?? '', known)]))
  const edges = new Map<string, FlowEdge>()
  const actionNames = new Map<string, string>()
  const addEdge = (source: string, target: string) => edges.set(`${source}→${target}`, { source, target })

  for (const [file, id] of nodeFiles) {
    const visited = new Set([file])
    const pending = [file]

    while (pending.length > 0) {
      const current = pending.pop() as string
      const currentImports = imports.get(current) ?? []
      const receivers = submitActionReceivers(current, sources.get(current) ?? '')
      // El formulario que recibe la action en `submitAction` es el que la llama: la flecha sale de él.
      const receiverNode = (name: string) => {
        const component = receivers.get(name)
        const target = component && currentImports.find(entry => entry.names.includes(component))?.target
        const node = target ? nodeFiles.get(target) : undefined
        return node && nodes.get(node)?.kind === 'form' ? node : id
      }

      for (const entry of currentImports) {
        const helpers = actionHelpers.get(entry.target)
        const targetNode = nodeFiles.get(entry.target)

        if (helpers) {
          for (const name of entry.names) {
            const action = helpers.get(name)
            if (!action) continue
            actionNames.set(action, name)
            addEdge(receiverNode(name), `action:${action}`)
          }
        } else if (targetNode) {
          if (targetNode !== id) addEdge(id, targetNode)
        } else if (!visited.has(entry.target)) {
          visited.add(entry.target)
          pending.push(entry.target)
        }
      }
    }
  }

  const actionsWithInput = new Set(listFormActions(repositoryRoot).map(action => action.name))
  for (const [file, helpers] of actionHelpers) {
    for (const [helper, action] of helpers) {
      const id = `action:${action}`
      if (nodes.has(id)) continue
      const importedHelper = actionNames.get(action) ?? helper
      nodes.set(id, {
        feature: featureOf(relative(file)),
        file: relative(file),
        id,
        kind: 'action',
        label: action,
        sublabel: importedHelper,
        usage: actionUsage(
          relative(file),
          importedHelper,
          helperFactories.get(`${file}:${importedHelper}`) ?? 'Server',
          actionsWithInput.has(action)
        ),
      })
    }
  }

  for (const usage of scanNbaseUsages(repositoryRoot)) {
    const [method, contractPath = ''] = usage.operation.split(' ')
    const endpoint = `${method} ${contractPath.startsWith(nbaseApiPrefix) ? contractPath.slice(nbaseApiPrefix.length) : contractPath}`

    for (const action of usage.actions.filter(name => nodes.has(`action:${name}`))) {
      nodes.set(`endpoint:${endpoint}`, { id: `endpoint:${endpoint}`, kind: 'endpoint', label: endpoint, operation: usage.operation })
      addEdge(`action:${action}`, `endpoint:${endpoint}`)
    }
  }

  return { edges: [...edges.values()], nodes: [...nodes.values()], unresolvedRoutes }
}
