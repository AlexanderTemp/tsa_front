// Módulo puro: lo usan la página del mapa, el plugin de Vite y las pruebas.

import type { ContractChange } from '../../contract-checker/core/openapi-contract'
import { type FormBuilderProject, type FormFilePlan, isFormEndpoint } from '../../form-builder/core/file-plan'
import type { FormCompatibility, TargetCompatibility } from '../../form-builder/core/form-compatibility'

export const flowNodeKinds = ['page', 'table', 'modal', 'form', 'action', 'endpoint'] as const

export type FlowNodeKind = (typeof flowNodeKinds)[number]

/** Ruta de un manifest y el componente que renderiza, tal como se leen en el navegador. */
export type FlowRoute = { component: string; feature: string; path: string; title: string }

export type ComponentUsage = { code: string; imports: string }

export type CrudTableKey = { feature: string; name: string }

/** `renames` asigna un campo que ya no está en la respuesta a su nombre nuevo; `columns`, los campos nuevos que se muestran. */
export type CrudTableSyncChoices = { columns: string[]; renames: Record<string, string> }

export type CrudTableSync = {
  /** Campos de la respuesta que la fila no tiene; `column` indica si se pueden mostrar como columna. */
  added: Array<{ column: boolean; name: string }>
  /** Campos de la fila que la respuesta ya no tiene; `suggested` es el campo nuevo del mismo tipo, si hay uno solo. */
  removed: Array<{ name: string; suggested: string | null }>
  /** Columnas que ganan o pierden el orden en el backend. */
  sorting: { added: string[]; removed: string[] }
}

export type CrudTableSyncPlan = { choices: CrudTableSyncChoices; plan: FormFilePlan; sync: CrudTableSync }

export type FlowNode = {
  /** Destinos de un formulario del editor, o el listado de una tabla de CRUD, que no coinciden con el contrato guardado. */
  contractTargets?: Array<{ label: string; result: TargetCompatibility }>
  crudTable?: CrudTableKey
  /** Archivo del componente o del helper de la action, relativo al proyecto. Los endpoints no tienen. */
  file?: string
  feature?: string
  /** Formulario del editor que genera el componente. */
  form?: { feature: string; name: string }
  id: string
  kind: FlowNodeKind
  label: string
  /** Operación del contrato de un endpoint, como `POST /api/v1/roles`. */
  operation?: string
  routes?: Array<{ path: string; title: string }>
  sublabel?: string
  /** Código para usarlo en otro componente. Las pantallas y los endpoints no tienen. */
  usage?: ComponentUsage
}

export type FlowEdge = { source: string; target: string }

export type FlowGraph = { edges: FlowEdge[]; nodes: FlowNode[]; unresolvedRoutes: FlowRoute[] }

export const flowNodeKindLabels: Record<FlowNodeKind, string> = {
  action: 'Action',
  endpoint: 'Endpoint',
  form: 'Formulario',
  modal: 'Modal',
  page: 'Pantalla',
  table: 'Tabla',
}

/** El nodo, lo que lleva hasta él y lo que alcanza: su recorrido completo, sin los nodos vecinos de otros recorridos. */
export function pathNodeIds(graph: Pick<FlowGraph, 'edges'>, id: string) {
  const walk = (from: keyof FlowEdge, to: keyof FlowEdge) => {
    const seen = new Set<string>()
    const pending = [id]
    while (pending.length > 0) {
      const current = pending.pop() as string
      for (const edge of graph.edges) {
        if (edge[from] === current && !seen.has(edge[to])) {
          seen.add(edge[to])
          pending.push(edge[to])
        }
      }
    }
    return seen
  }

  return new Set([id, ...walk('source', 'target'), ...walk('target', 'source')])
}

/** Lo que se muestra del mapa: una pantalla, las pantallas de una feature o, sin ninguna de las dos, todo. */
export type FlowScope = { feature: string | null; page: string | null }

export function unusedNodeIds(graph: Pick<FlowGraph, 'edges' | 'nodes'>) {
  const targets = new Set(graph.edges.map(edge => edge.target))
  return new Set(graph.nodes.filter(node => node.kind !== 'page' && !targets.has(node.id)).map(node => node.id))
}

/** Las pantallas del alcance con todo lo que alcanzan: modales, formularios, actions y endpoints. */
export function scopeFlowGraph(graph: FlowGraph, { feature, page }: FlowScope): FlowGraph {
  const unused = unusedNodeIds(graph)
  const roots = page
    ? graph.nodes.filter(node => node.id === page)
    : feature
      ? graph.nodes.filter(node => node.feature === feature && (node.kind === 'page' || unused.has(node.id)))
      : null
  if (!roots) return graph

  const kept = new Set<string>()
  const pending = roots.map(node => node.id)
  while (pending.length > 0) {
    const current = pending.pop() as string
    if (kept.has(current)) continue
    kept.add(current)
    for (const edge of graph.edges) if (edge.source === current) pending.push(edge.target)
  }

  const routeFeature = page ? roots[0]?.feature : feature
  return {
    edges: graph.edges.filter(edge => kept.has(edge.source) && kept.has(edge.target)),
    nodes: graph.nodes.filter(node => kept.has(node.id)),
    unresolvedRoutes: page ? [] : graph.unresolvedRoutes.filter(route => route.feature === routeFeature),
  }
}

export type FlowContractIssue = { notes: string[]; status: 'incompatible' | 'warning' }

/**
 * Nodos que afecta el contrato: los endpoints con cambios incompatibles en el backend, los formularios y tablas cuyas
 * actions los llaman y los formularios que no coinciden con el contrato guardado.
 */
export function flowContractIssues(graph: Pick<FlowGraph, 'edges' | 'nodes'>, breaking: ContractChange[]) {
  const issues = new Map<string, FlowContractIssue>()
  const add = (id: string, status: FlowContractIssue['status'], notes: string[]) => {
    const current = issues.get(id)
    issues.set(id, { notes: [...(current?.notes ?? []), ...notes], status: current?.status === 'incompatible' ? current.status : status })
  }

  for (const node of graph.nodes) {
    const changes = breaking.filter(change => node.operation && change.operations.includes(node.operation))
    if (changes.length > 0)
      add(
        node.id,
        'incompatible',
        changes.map(change => `${change.location}: ${change.message}`)
      )
    for (const { label, result } of node.contractTargets ?? []) {
      add(
        node.id,
        result.status === 'incompatible' ? 'incompatible' : 'warning',
        result.notes.map(note => `${label}: ${note}`)
      )
    }
  }

  const byId = new Map(graph.nodes.map(node => [node.id, node]))
  const usedBy = (id: string, kind: FlowNodeKind) =>
    graph.edges.flatMap(edge => {
      const target = edge.source === id ? byId.get(edge.target) : undefined
      return target?.kind === kind ? [target] : []
    })

  for (const node of graph.nodes) {
    if (node.kind !== 'form' && node.kind !== 'table') continue
    const endpoints = new Set(usedBy(node.id, 'action').flatMap(action => usedBy(action.id, 'endpoint')))
    for (const endpoint of endpoints) {
      const notes = issues.get(endpoint.id)?.notes
      if (notes)
        add(
          node.id,
          'warning',
          notes.map(note => `${endpoint.label} · ${note}`)
        )
    }
  }

  return issues
}

/**
 * Nodos a los que se puede conectar un formulario del editor: las actions de su feature que reciben datos y los
 * endpoints con cuerpo y sin parámetros en la ruta, las mismas opciones que ofrece el editor de formularios.
 */
export function formConnectTargets(
  graph: Pick<FlowGraph, 'nodes'>,
  form: FlowNode,
  project: Pick<FormBuilderProject, 'actions' | 'endpoints'>
) {
  if (!form.form) return new Set<string>()

  const feature = form.form.feature
  const actions = new Set(project.actions.filter(action => action.feature === feature).map(action => action.name))
  const endpoints = new Set(project.endpoints.filter(isFormEndpoint).map(endpoint => endpoint.key))
  return new Set(
    graph.nodes
      .filter(node => (node.kind === 'action' ? actions.has(node.label) : node.kind === 'endpoint' && endpoints.has(node.label)))
      .map(node => node.id)
  )
}

export type FlowDropState = { note?: string; state: 'blocked' | 'target' | 'warning' }

export function formDropStates(
  graph: Pick<FlowGraph, 'nodes'>,
  form: FlowNode,
  project: Pick<FormBuilderProject, 'actions' | 'endpoints'>,
  compatibility: FormCompatibility | null
) {
  const targets = formConnectTargets(graph, form, project)
  const states = new Map<string, FlowDropState>()

  for (const node of graph.nodes) {
    if (node.id === form.id) continue
    const result = !targets.has(node.id)
      ? null
      : node.kind === 'action'
        ? compatibility?.actions[node.label]
        : compatibility?.endpoints[node.label]

    if (!targets.has(node.id) || result?.status === 'incompatible') {
      states.set(node.id, { note: result?.notes[0], state: 'blocked' })
    } else {
      states.set(node.id, { note: result?.notes[0], state: result?.status === 'warning' ? 'warning' : 'target' })
    }
  }

  return states
}

export const flowColumnWidth = 300
export const flowRowHeight = 76
/** Ancho de la tarjeta de un nodo (`w-60`) y la altura de su centro, por donde pasan las líneas por los huecos. */
export const flowCardWidth = 240
const flowCardCenter = 31

/** Tramo recto por el hueco que una conexión reserva en una columna intermedia. */
export type FlowWaypoint = { x1: number; x2: number; y: number }

/**
 * Una columna por tipo de nodo presente, en el orden del flujo. Dentro de cada columna, los nodos se ordenan por la
 * posición media de los que apuntan a ellos, lo que reduce los cruces. Una conexión que salta columnas reserva un hueco
 * en cada columna intermedia y su línea pasa por esos huecos: si no, podría pasar detrás de otro nodo y parecer que lo
 * atraviesa.
 */
export function layoutFlowGraph(graph: Pick<FlowGraph, 'edges' | 'nodes'>) {
  const kinds = flowNodeKinds.filter(kind => graph.nodes.some(node => node.kind === kind))
  const columnOf = new Map(graph.nodes.map(node => [node.id, kinds.indexOf(node.kind)]))
  const columns = kinds.map(kind => graph.nodes.filter(node => node.kind === kind).map(node => node.id))
  const parents = new Map<string, string[]>()
  const gaps = new Map<string, Array<{ column: number; slot: string }>>()
  const link = (source: string, target: string) => parents.set(target, [...(parents.get(target) ?? []), source])

  for (const edge of graph.edges) {
    const id = `${edge.source}→${edge.target}`
    const from = columnOf.get(edge.source) ?? 0
    const to = columnOf.get(edge.target) ?? 0
    let previous = edge.source
    for (let column = from + 1; column < to; column += 1) {
      const slot = `${id}@${column}`
      columns[column]?.push(slot)
      gaps.set(id, [...(gaps.get(id) ?? []), { column, slot }])
      link(previous, slot)
      previous = slot
    }
    link(previous, edge.target)
  }

  const rows = new Map<string, number>()
  const positions = new Map<string, { x: number; y: number }>()

  for (const [column, slots] of columns.entries()) {
    const weight = (slot: string) => {
      const placed = (parents.get(slot) ?? []).filter(parent => rows.has(parent))
      return placed.length > 0 ? placed.reduce((sum, parent) => sum + (rows.get(parent) ?? 0), 0) / placed.length : Number.POSITIVE_INFINITY
    }
    const ordered = slots
      .map((slot, index) => ({ index, slot, weight: weight(slot) }))
      .sort((left, right) => left.weight - right.weight || left.index - right.index)

    for (const [row, { slot }] of ordered.entries()) {
      rows.set(slot, row)
      if (columnOf.has(slot)) positions.set(slot, { x: column * flowColumnWidth, y: row * flowRowHeight })
    }
  }

  const waypoints = new Map(
    [...gaps].map(([id, edgeGaps]) => [
      id,
      edgeGaps.map(
        ({ column, slot }): FlowWaypoint => ({
          x1: column * flowColumnWidth,
          x2: column * flowColumnWidth + flowCardWidth,
          y: (rows.get(slot) ?? 0) * flowRowHeight + flowCardCenter,
        })
      ),
    ])
  )

  return { positions, waypoints }
}
