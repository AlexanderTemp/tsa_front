import '@xyflow/react/dist/style.css'
import '../form-builder/form-builder.css'
import './flow-map.css'
import { Alert, Button, buttonVariants, Spinner } from '@heroui/react'
import { Background, Controls, ReactFlow } from '@xyflow/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { appManifests } from '@/app/router/app-manifests'
import { useAppTheme } from '@/shared/hooks/use-app-theme'
import { useVisualStyle } from '@/shared/hooks/use-visual-style'
import { DropdownResponsive } from '@/shared/ui/dropdown/dropdown-responsive'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'
import type { ContractChange } from '../contract-checker/core/openapi-contract'
import { contractCheckerApi } from '../contract-checker/ui/contract-checker-api'
import { DevHeader } from '../dev-header'
import type { FormBuilderProject } from '../form-builder/core/file-plan'
import type { FormCompatibility } from '../form-builder/core/form-compatibility'
import type { FormSpec } from '../form-builder/core/form-spec'
import { endpointActionChanges } from '../form-builder/ui/action-settings'
import { DevIcon } from '../form-builder/ui/dev-icon'
import { formBuilderApi } from '../form-builder/ui/form-builder-api'
import { SelectSetting } from '../form-builder/ui/inspector-controls'
import { withMapReturn } from '../map-return'
import { devToolsPaths } from '../paths'
import { UsageSnippet } from '../usage-snippet'
import {
  type FlowContractIssue,
  type FlowGraph,
  type FlowNode,
  flowContractIssues,
  flowNodeKindLabels,
  flowNodeKinds,
  formDropStates,
  layoutFlowGraph,
  pathNodeIds,
  scopeFlowGraph,
  unusedNodeIds,
} from './core/flow-graph'
import { ConnectFormDialog } from './ui/connect-form-dialog'
import { type FlowMapEdge, RoutedEdge } from './ui/flow-edge'
import { flowMapApi } from './ui/flow-map-api'
import { contractIssueLabels, type FlowMapNode, FlowNodeCard, flowKindStyles } from './ui/flow-node'
import { collectFlowRoutes } from './ui/flow-routes'
import { SyncTableDialog } from './ui/sync-table-dialog'

const nodeTypes = { flow: FlowNodeCard }
const edgeTypes = { routed: RoutedEdge }
const allFeatures = 'todas'
const allPages = 'todas'

type PendingConnection = { changes: Partial<FormSpec['action']>; formId: string }

function NodeLinkList({ nodes, onSelect, title }: { nodes: FlowNode[]; onSelect: (id: string) => void; title: string }) {
  if (nodes.length === 0) return null

  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="text-[11.5px] font-medium text-muted">{title}</h3>
      <ul className="flex flex-col gap-1">
        {nodes.map(node => (
          <li key={node.id}>
            <button
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12.5px] text-foreground hover:bg-default"
              onClick={() => onSelect(node.id)}
              type="button"
            >
              <DevIcon className={flowKindStyles[node.kind].className} name={flowKindStyles[node.kind].icon} size={14} />
              <span className="min-w-0 truncate">{node.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

const blockItems = [
  { description: 'Ruta con su página en el shell.', key: 'page', label: 'Pantalla' },
  { description: 'Componente con DataTable.', key: 'table', label: 'Tabla' },
  { description: 'Modal o drawer global.', key: 'modal', label: 'Modal' },
  { description: 'Se diseña en el editor de formularios.', key: 'form', label: 'Formulario' },
  { description: 'Server action con su contrato.', key: 'action', label: 'Action' },
  { description: 'Tabla, modal de detalle y action de carga.', key: 'resource', label: 'Recurso' },
  { description: 'Tabla, formulario y actions de un recurso del backend.', key: 'crud', label: 'CRUD' },
]

function ContractIssueNote({ issue, node, onSync }: { issue: FlowContractIssue; node: FlowNode; onSync: (() => void) | null }) {
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className={`text-[11.5px] font-medium ${contractIssueLabels[issue.status].className}`}>Contrato del backend</h3>
      <ul className="flex list-disc flex-col gap-1 pl-4 text-[12px] leading-4 text-foreground wrap-anywhere">
        {issue.notes.map(note => (
          <li key={note}>{note}</li>
        ))}
      </ul>
      <p className="text-[12px] leading-4 text-muted">
        {node.kind === 'endpoint' ? (
          <>
            Para adoptarlo, ejecutar <code className="font-mono">bun run generate:nbase-api</code> y revisar los formularios y tablas que lo
            usan.
          </>
        ) : (
          <>
            Con el contrato adoptado (<code className="font-mono">bun run generate:nbase-api</code>),{' '}
            {node.form ? (
              'el editor de formularios ajusta los campos con un clic.'
            ) : onSync ? (
              'el botón Actualizar desde el contrato ajusta la fila, el orden y las columnas de la tabla.'
            ) : (
              <>
                <code className="font-mono">bun run check:types</code> marca los cambios de tipos; los de reglas, como largos o rangos, se
                ajustan en el código.
              </>
            )}
          </>
        )}
      </p>
      {onSync ? (
        <Button className="self-start" onPress={onSync} size="sm" variant="secondary">
          <DevIcon name="refresh" size={15} />
          Actualizar desde el contrato
        </Button>
      ) : null}
    </section>
  )
}

function UnusedNote() {
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="text-[11.5px] font-medium text-warning">Sin conexiones</h3>
      <p className="text-[12px] leading-4 text-muted">
        Ningún nodo del mapa lo importa. Si es nuevo, importarlo donde se use; si se abre por su clave o desde código compartido, el mapa no
        lo ve.
      </p>
    </section>
  )
}

type NodeDetailProps = {
  contractIssue: FlowContractIssue | undefined
  onSyncTable: (() => void) | null
  graph: FlowGraph
  isFocused: boolean
  isUnused: boolean
  node: FlowNode
  onConnect: (() => void) | null
  onFocusPage: (path: string) => void
  onSelect: (id: string) => void
}

function NodeDetail({ contractIssue, graph, isFocused, isUnused, node, onConnect, onFocusPage, onSelect, onSyncTable }: NodeDetailProps) {
  const byId = new Map(graph.nodes.map(item => [item.id, item]))
  const related = (from: 'source' | 'target', to: 'source' | 'target') =>
    graph.edges.flatMap(edge => (edge[from] === node.id ? [byId.get(edge[to])] : [])).filter((item): item is FlowNode => Boolean(item))
  const [isOpening, setIsOpening] = useState(false)

  const openFile = (file: string) => {
    setIsOpening(true)
    fetch(`/__open-in-editor?file=${encodeURIComponent(file)}`).finally(() => setIsOpening(false))
  }

  return (
    <aside className="flex w-80 shrink-0 flex-col gap-4 overflow-y-auto border-l border-separator bg-background p-4">
      <div className="flex flex-col gap-1">
        <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-muted">
          <DevIcon className={flowKindStyles[node.kind].className} name={flowKindStyles[node.kind].icon} size={14} />
          {flowNodeKindLabels[node.kind]}
          {node.feature ? <span className="normal-case tracking-normal">· {node.feature}</span> : null}
        </span>
        <h2 className="wrap-break-word text-[15px] font-semibold text-foreground">{node.label}</h2>
        {node.sublabel && node.kind !== 'page' ? <code className="break-all font-mono text-[12px] text-muted">{node.sublabel}</code> : null}
      </div>

      {contractIssue ? <ContractIssueNote issue={contractIssue} node={node} onSync={onSyncTable} /> : null}

      {node.routes?.length ? (
        <section className="flex flex-col gap-1.5">
          <h3 className="text-[11.5px] font-medium text-muted">Rutas</h3>
          {node.routes.map(route =>
            route.path.includes(':') ? (
              <code className="font-mono text-[12.5px] text-foreground" key={route.path}>
                {route.path}
              </code>
            ) : (
              <Link className="font-mono text-[12.5px] text-accent hover:underline" key={route.path} target="_blank" to={route.path}>
                {route.path}
              </Link>
            )
          )}
          {!isFocused && node.routes[0] ? (
            <Button className="self-start" onPress={() => node.routes?.[0] && onFocusPage(node.routes[0].path)} size="sm" variant="ghost">
              <DevIcon name="preview" size={15} />
              Ver solo esta pantalla
            </Button>
          ) : null}
        </section>
      ) : null}

      {node.kind === 'form' ? (
        <section className="flex flex-col gap-1.5">
          <h3 className="text-[11.5px] font-medium text-muted">Server action</h3>
          {node.form && onConnect ? (
            <>
              <Button className="self-start" onPress={onConnect} size="sm" variant="secondary">
                <DevIcon name="block:action" size={15} />
                Cambiar la action
              </Button>
              <p className="text-[12px] leading-4 text-muted">
                También se conecta arrastrando desde el punto verde del formulario hasta una action o un endpoint del mapa.
              </p>
            </>
          ) : (
            <p className="text-[12px] leading-4 text-muted">
              {node.form
                ? 'No se pudieron leer las actions y endpoints del proyecto: la conexión se cambia desde el editor de formularios.'
                : 'Formulario escrito a mano: la action se cambia en su código.'}
            </p>
          )}
        </section>
      ) : null}

      <div className="flex flex-col gap-2">
        {node.file ? (
          <>
            <code className="break-all font-mono text-[11.5px] text-muted">{node.file}</code>
            <Button isPending={isOpening} onPress={() => node.file && openFile(node.file)} size="sm" variant="secondary">
              <DevIcon name="code" size={15} />
              Abrir en el editor de código
            </Button>
          </>
        ) : null}
        {node.form ? (
          <Link
            className="text-[12.5px] text-accent hover:underline"
            to={`${devToolsPaths.formBuilder}?editar=${node.form.feature}/${node.form.name}`}
          >
            Abrir en el editor de formularios
          </Link>
        ) : null}
        {node.kind === 'endpoint' ? (
          <Link className="text-[12.5px] text-accent hover:underline" to={devToolsPaths.contractChecker}>
            Ver en el contrato del backend
          </Link>
        ) : null}
      </div>

      {isUnused ? <UnusedNote /> : null}

      {node.usage ? (
        <section className="flex flex-col gap-1.5">
          <h3 className="text-[11.5px] font-medium text-muted">Código para usarlo</h3>
          <UsageSnippet usage={node.usage} />
        </section>
      ) : null}

      <NodeLinkList nodes={related('target', 'source')} onSelect={onSelect} title="Llega desde" />
      <NodeLinkList nodes={related('source', 'target')} onSelect={onSelect} title="Usa" />
    </aside>
  )
}

export function FlowMapPage() {
  const { isDarkMode, resolvedTheme } = useAppTheme()
  const { style } = useVisualStyle()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const [graph, setGraph] = useState<FlowGraph | null>(null)
  const [project, setProject] = useState<FormBuilderProject | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [connectingFrom, setConnectingFrom] = useState<string | null>(null)
  const [pending, setPending] = useState<PendingConnection | null>(null)
  const [compatibilities, setCompatibilities] = useState<ReadonlyMap<string, FormCompatibility>>(new Map())
  const [contractChanges, setContractChanges] = useState<ContractChange[]>([])
  const [contractError, setContractError] = useState<string | null>(null)
  const [syncingTable, setSyncingTable] = useState<FlowNode | null>(null)

  const load = useCallback(() => {
    setIsLoading(true)
    setCompatibilities(new Map())
    formBuilderApi
      .loadProject()
      .then(setProject)
      .catch(() => setProject(null))
    contractCheckerApi
      .loadReport()
      .then(result => {
        setContractChanges(result.report.breaking)
        setContractError(null)
      })
      .catch((reason: unknown) => {
        setContractChanges([])
        setContractError(reason instanceof Error ? reason.message : String(reason))
      })
    flowMapApi
      .loadGraph(collectFlowRoutes(appManifests, ['dev-tools']))
      .then(nextGraph => {
        setGraph(nextGraph)
        setError(null)
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : String(reason)))
      .finally(() => setIsLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const pages = useMemo(() => (graph?.nodes ?? []).filter(node => node.kind === 'page'), [graph])
  const features = useMemo(() => [...new Set(pages.flatMap(node => (node.feature ? [node.feature] : [])))].sort(), [pages])

  // El alcance vive en la URL: se conserva al recargar y se puede compartir. Sin feature, se abre la primera.
  const featureParam = searchParams.get('feature')
  const feature =
    featureParam === allFeatures ? null : featureParam && features.includes(featureParam) ? featureParam : (features[0] ?? null)
  const pagePath = searchParams.get('pantalla')
  const focusedPage = pagePath ? pages.find(node => node.routes?.some(route => route.path === pagePath)) : undefined
  const scopePages = feature ? pages.filter(node => node.feature === feature) : pages

  const mapUrl = `${location.pathname}${location.search}`

  const setScope = (nextFeature: string | null, nextPage: string | null) => {
    setSelectedId(null)
    setSearchParams({ feature: nextFeature ?? allFeatures, ...(nextPage ? { pantalla: nextPage } : {}) }, { replace: true })
  }

  const visible = useMemo(
    () => (graph ? scopeFlowGraph(graph, { feature, page: focusedPage?.id ?? null }) : null),
    [graph, feature, focusedPage]
  )
  const selected = visible?.nodes.find(node => node.id === selectedId) ?? null
  const highlighted = useMemo(() => (visible && selected ? pathNodeIds(visible, selected.id) : null), [visible, selected])
  const unused = useMemo(() => (graph ? unusedNodeIds(graph) : new Set<string>()), [graph])
  const contractIssues = useMemo(
    () => (graph ? flowContractIssues(graph, contractChanges) : new Map<string, FlowContractIssue>()),
    [graph, contractChanges]
  )
  const affected = visible?.nodes.filter(node => contractIssues.has(node.id)) ?? []
  const connectingNode = visible?.nodes.find(node => node.id === connectingFrom)
  const dropStates = useMemo(
    () =>
      visible && project && connectingNode
        ? formDropStates(visible, connectingNode, project, compatibilities.get(connectingNode.id) ?? null)
        : null,
    [visible, project, connectingNode, compatibilities]
  )

  const loadCompatibility = (nodeId: string) => {
    const form = visible?.nodes.find(node => node.id === nodeId)?.form
    if (!form || compatibilities.has(nodeId)) return
    formBuilderApi
      .loadSpec(form.feature, form.name)
      .then(({ spec }) => formBuilderApi.compatibility(spec))
      .then(result => setCompatibilities(current => new Map(current).set(nodeId, result)))
      .catch(() => undefined)
  }

  const { edges, nodes } = useMemo(() => {
    if (!visible) return { edges: [] as FlowMapEdge[], nodes: [] as FlowMapNode[] }
    const { positions, waypoints } = layoutFlowGraph(visible)

    return {
      edges: visible.edges.map((edge): FlowMapEdge => {
        const id = `${edge.source}→${edge.target}`
        const isOnPath = highlighted?.has(edge.source) && highlighted.has(edge.target)
        return {
          animated: Boolean(isOnPath),
          data: { waypoints: waypoints.get(id) ?? [] },
          id,
          source: edge.source,
          style: highlighted ? (isOnPath ? { stroke: 'var(--accent)', strokeWidth: 2 } : { opacity: 0.12 }) : undefined,
          target: edge.target,
          type: 'routed',
        }
      }),
      nodes: visible.nodes.map(
        (node): FlowMapNode => ({
          data: {
            canConnect: Boolean(project && node.form),
            contractIssue: contractIssues.get(node.id) ?? null,
            drop: dropStates?.get(node.id) ?? null,
            isDimmed: Boolean(highlighted && !highlighted.has(node.id)),
            isSelected: node.id === selected?.id,
            isUnused: unused.has(node.id),
            node,
          },
          id: node.id,
          position: positions.get(node.id) ?? { x: 0, y: 0 },
          type: 'flow',
        })
      ),
    }
  }, [visible, highlighted, selected, project, dropStates, unused, contractIssues])

  const openConnection = (formId: string, targetId?: string) => {
    const target = visible?.nodes.find(node => node.id === targetId)
    const changes: PendingConnection['changes'] = !target
      ? {}
      : target.kind === 'action'
        ? { enabled: true, existing: target.label, source: 'existing' }
        : endpointActionChanges(target.label, project)
    setSelectedId(formId)
    setPending({ changes, formId })
  }

  const pendingForm = visible?.nodes.find(node => node.id === pending?.formId)

  return (
    <div className="form-builder flex h-dvh flex-col bg-background text-foreground">
      <DevHeader title="Mapa de flujo">
        <Button isDisabled={isLoading} onPress={load} size="sm" variant="secondary">
          {isLoading ? <Spinner size="sm" /> : <DevIcon name="refresh" size={16} />}
          <span className="hidden sm:inline">Volver a leer el código</span>
        </Button>
      </DevHeader>

      <div className="flex flex-wrap items-end gap-x-6 gap-y-3 border-b border-separator px-4 py-3 sm:px-6">
        <div className="w-48">
          <SelectSetting
            isSearchable
            label="Feature"
            onChange={value => setScope(value === allFeatures ? null : value, null)}
            options={[{ id: allFeatures, label: 'Mapa completo' }, ...features.map(item => ({ id: item, label: item }))]}
            value={feature ?? allFeatures}
          />
        </div>
        <div className="w-60">
          <SelectSetting
            isSearchable
            label="Pantalla"
            onChange={value => setScope(feature, value === allPages ? null : value)}
            options={[
              { id: allPages, label: feature ? 'Todas las de la feature' : 'Todas' },
              ...scopePages.flatMap(node => {
                const path = node.routes?.[0]?.path
                return path ? [{ id: path, label: feature ? node.label : `${node.label} · ${node.feature}` }] : []
              }),
            ]}
            value={focusedPage?.routes?.[0]?.path ?? allPages}
          />
        </div>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 pb-2 text-[12.5px] text-muted">
          {flowNodeKinds.map(kind => (
            <li className="flex items-center gap-1.5" key={kind}>
              <DevIcon className={flowKindStyles[kind].className} name={flowKindStyles[kind].icon} size={14} />
              {flowNodeKindLabels[kind]}
              <span className="tabular-nums text-foreground">{visible?.nodes.filter(node => node.kind === kind).length ?? 0}</span>
            </li>
          ))}
        </ul>
        <AppTooltip
          content="Clic en un nodo para ver su recorrido. Para cambiar la action de un formulario del editor, arrastrar desde su punto verde: en verde los destinos compatibles, en ámbar los que tienen avisos. Los endpoints que cambiaron en el backend se marcan como Incompatible, y los formularios y tablas que los usan o no coinciden con el contrato, como Revisar contrato."
          placement="bottom"
        >
          <Button aria-label="Cómo usar el mapa" className="mb-1 text-muted" isIconOnly size="sm" variant="ghost">
            <DevIcon name="info" size={16} />
          </Button>
        </AppTooltip>
        <div className="mb-1 ml-auto">
          <DropdownResponsive
            ariaLabel="Agregar al mapa"
            renderTrigger={() => (
              <>
                <DevIcon name="add" size={16} />
                Agregar
              </>
            )}
            sections={[
              {
                items: feature
                  ? blockItems.map(item => ({
                      ...item,
                      href:
                        item.key === 'form'
                          ? withMapReturn(devToolsPaths.formBuilder, { feature }, mapUrl)
                          : withMapReturn(devToolsPaths.featureBuilder, { bloque: item.key, feature, vista: 'agregar' }, mapUrl),
                    }))
                  : [
                      {
                        description: 'Elegir una feature para agregarle pantallas, tablas, modales o formularios.',
                        isReadOnly: true,
                        key: 'hint',
                        label: 'Mapa completo',
                      },
                    ],
                key: 'blocks',
                title: feature ? `Agregar a ${feature}` : undefined,
              },
              {
                items: [
                  {
                    description: 'Carpeta, manifest y ruta raíz.',
                    href: withMapReturn(devToolsPaths.featureBuilder, { vista: 'nueva' }, mapUrl),
                    key: 'feature',
                    label: 'Nueva feature',
                  },
                ],
                key: 'feature',
              },
            ]}
            size="sm"
            triggerClassName={`${buttonVariants({ size: 'sm', variant: 'secondary' })} inline-flex gap-1.5`}
          />
        </div>
      </div>

      {error ? (
        <div className="p-4">
          <Alert status="danger">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>No se pudo leer el código</Alert.Title>
              <Alert.Description>{error} El mapa requiere `bun run dev`.</Alert.Description>
            </Alert.Content>
          </Alert>
        </div>
      ) : null}

      {affected.length > 0 ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-separator px-4 py-2 text-[12px] sm:px-6">
          <span className="text-muted">Afectados por el contrato del backend:</span>
          {affected.map(node => (
            <button
              aria-label={`${flowNodeKindLabels[node.kind]} ${node.label}`}
              className={`inline-flex items-center gap-1 hover:underline ${contractIssueLabels[contractIssues.get(node.id)?.status ?? 'warning'].className}`}
              key={node.id}
              onClick={() => {
                setSelectedId(node.id)
                loadCompatibility(node.id)
              }}
              type="button"
            >
              <DevIcon className={flowKindStyles[node.kind].className} name={flowKindStyles[node.kind].icon} size={13} />
              {node.label}
            </button>
          ))}
        </div>
      ) : null}

      {contractError ? (
        <p className="border-b border-separator px-4 py-2 text-[12px] text-muted sm:px-6">
          No se comparó con el contrato del backend: {contractError}
        </p>
      ) : null}

      {visible?.unresolvedRoutes.length ? (
        <p className="border-b border-separator px-4 py-2 text-[12px] text-muted sm:px-6">
          Rutas cuyo componente no está en su feature y no aparecen en el mapa:{' '}
          {visible.unresolvedRoutes.map(route => `${route.path} (${route.component})`).join(', ')}.
        </p>
      ) : null}

      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1">
          {graph ? (
            // React Flow pone la clase `light` o `dark` en su contenedor, y esa clase vuelve a aplicar los tokens base del
            // tema: repetir el tema y el estilo del documento conserva la familia de color y el estilo visual en el lienzo.
            <ReactFlow
              colorMode={isDarkMode ? 'dark' : 'light'}
              data-style={style}
              data-theme={resolvedTheme}
              edges={edges}
              edgeTypes={edgeTypes}
              fitView
              isValidConnection={connection => {
                const state = dropStates?.get(connection.target)?.state
                return state === 'target' || state === 'warning'
              }}
              key={`${feature}|${focusedPage?.id ?? ''}`}
              maxZoom={1.5}
              minZoom={0.15}
              nodes={nodes}
              connectOnClick={false}
              nodesDraggable={false}
              nodeTypes={nodeTypes}
              onConnect={connection => openConnection(connection.source, connection.target)}
              onConnectEnd={() => setConnectingFrom(null)}
              onConnectStart={(_, { nodeId }) => {
                setConnectingFrom(nodeId)
                if (nodeId) loadCompatibility(nodeId)
              }}
              onNodeClick={(_, node) => {
                setSelectedId(node.id)
                loadCompatibility(node.id)
              }}
              onPaneClick={() => setSelectedId(null)}
            >
              <Background />
              <Controls showInteractive={false} />
            </ReactFlow>
          ) : null}
        </div>
        {visible && selected ? (
          <NodeDetail
            contractIssue={contractIssues.get(selected.id)}
            graph={visible}
            isFocused={selected.id === focusedPage?.id}
            isUnused={unused.has(selected.id)}
            node={selected}
            onConnect={project && selected.form ? () => openConnection(selected.id) : null}
            onFocusPage={path => setScope(selected.feature ?? null, path)}
            onSelect={setSelectedId}
            onSyncTable={selected.crudTable ? () => setSyncingTable(selected) : null}
          />
        ) : null}
      </div>

      {syncingTable?.crudTable ? (
        <SyncTableDialog
          onApplied={() => {
            setSyncingTable(null)
            load()
          }}
          onClose={() => setSyncingTable(null)}
          table={syncingTable.crudTable}
          title={syncingTable.label}
        />
      ) : null}

      {pending && pendingForm?.form && project ? (
        <ConnectFormDialog
          changes={pending.changes}
          form={pendingForm.form}
          onApplied={() => {
            setPending(null)
            load()
          }}
          onClose={() => setPending(null)}
          project={project}
          title={pendingForm.label}
        />
      ) : null}
    </div>
  )
}
