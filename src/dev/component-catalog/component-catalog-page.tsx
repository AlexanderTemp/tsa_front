import '../form-builder/form-builder.css'
import { Alert, Button, SearchField, Spinner, Tabs } from '@heroui/react'
import { type ReactNode, useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { appManifests } from '@/app/router/app-manifests'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'
import { DevHeader } from '../dev-header'
import type { FlowGraph, FlowNode, FlowNodeKind } from '../flow-map/core/flow-graph'
import { flowMapApi } from '../flow-map/ui/flow-map-api'
import { flowKindStyles } from '../flow-map/ui/flow-node'
import { collectFlowRoutes } from '../flow-map/ui/flow-routes'
import type { FormBuilderProject, FormSummary } from '../form-builder/core/file-plan'
import { clearDraft, discardDraft, isDraftDirty, readDraft } from '../form-builder/state/form-draft'
import { DevIcon } from '../form-builder/ui/dev-icon'
import { formBuilderApi } from '../form-builder/ui/form-builder-api'
import { SelectSetting } from '../form-builder/ui/inspector-controls'
import { devToolsPaths } from '../paths'
import { UsageLine, UsageSnippet } from '../usage-snippet'
import { DeleteFormDialog, FormCard, InvalidFormCard } from './form-cards'

const allFeatures = 'todas'
const allKinds = 'todos'

const sections: Array<{ description: string; kind: FlowNodeKind; slug: string; title: string }> = [
  { description: 'Componentes con DataTable. Se colocan en una pantalla.', kind: 'table', slug: 'tablas', title: 'Tablas' },
  { description: 'Se abren con su helper desde un botón o una acción de fila.', kind: 'modal', slug: 'modales', title: 'Modales' },
  {
    description: 'Los del editor se generan desde su spec en src/features/*/forms; los demás se escriben a mano.',
    kind: 'form',
    slug: 'formularios',
    title: 'Formularios',
  },
  { description: 'Helpers de cliente de las server actions.', kind: 'action', slug: 'actions', title: 'Actions' },
]

function includesQuery(values: Array<string | undefined>, query: string) {
  return values.filter(Boolean).join(' ').toLocaleLowerCase('es').includes(query.trim().toLocaleLowerCase('es'))
}

function ComponentCard({ node, usages }: { node: FlowNode; usages: string[] }) {
  const style = flowKindStyles[node.kind]
  const [isOpening, setIsOpening] = useState(false)

  const openFile = (file: string) => {
    setIsOpening(true)
    fetch(`/__open-in-editor?file=${encodeURIComponent(file)}`).finally(() => setIsOpening(false))
  }

  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-2xl border border-separator bg-content1 p-4">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-default">
          <DevIcon className={style.className} name={style.icon} size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-semibold text-foreground">{node.label}</h3>
          {node.kind === 'modal' && node.sublabel ? (
            <p className="truncate font-mono text-[12px] text-foreground/80" title={node.sublabel}>
              {node.sublabel}
            </p>
          ) : null}
          <p className="truncate font-mono text-[12px] text-muted" title={node.file}>
            {node.file}
          </p>
        </div>
        {node.file ? (
          <AppTooltip content="Abrir en el editor de código" placement="top">
            <Button
              aria-label={`Abrir ${node.label} en el editor de código`}
              className="text-muted hover:text-foreground"
              isIconOnly
              isPending={isOpening}
              onPress={() => node.file && openFile(node.file)}
              size="sm"
              variant="ghost"
            >
              <DevIcon name="code" size={16} />
            </Button>
          </AppTooltip>
        ) : null}
      </div>
      <UsageLine usages={usages} />
      {node.usage ? <UsageSnippet usage={node.usage} /> : null}
    </article>
  )
}

function CatalogSection({
  action,
  children,
  count,
  description,
  title,
}: {
  action?: ReactNode
  children: ReactNode
  count: number
  description: string
  title: string
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-lg font-semibold text-foreground">
            {title} <span className="font-normal text-muted">{count}</span>
          </h2>
          <p className="text-[12.5px] text-muted">{description}</p>
        </div>
        {action}
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] gap-4">{children}</div>
    </section>
  )
}

export function ComponentCatalogPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [graph, setGraph] = useState<FlowGraph | null>(null)
  const [project, setProject] = useState<FormBuilderProject | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState(readDraft)
  const [deleting, setDeleting] = useState<FormSummary | null>(null)

  const load = useCallback(() => {
    setIsLoading(true)
    Promise.all([flowMapApi.loadGraph(collectFlowRoutes(appManifests, ['dev-tools'])), formBuilderApi.loadProject()])
      .then(([nextGraph, nextProject]) => {
        setGraph(nextGraph)
        setProject(nextProject)
        setError(null)
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : String(reason)))
      .finally(() => setIsLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const nodes = (graph?.nodes ?? []).filter(node => sections.some(section => section.kind === node.kind) && !node.form)
  const forms = project?.forms ?? []
  const features = [...new Set([...nodes.flatMap(node => (node.feature ? [node.feature] : [])), ...forms.map(form => form.feature)])].sort()
  const featureParam = searchParams.get('feature')
  const feature = featureParam && features.includes(featureParam) ? featureParam : null
  const kindParam = searchParams.get('tipo')
  const selectedSlug = sections.some(section => section.slug === kindParam) ? (kindParam as string) : allKinds

  const visibleNodes = nodes.filter(
    node => (!feature || node.feature === feature) && includesQuery([node.label, node.sublabel, node.file], query)
  )
  const visibleForms = forms.filter(
    form => (!feature || form.feature === feature) && includesQuery([form.spec?.title, form.feature, form.name], query)
  )
  const countOf = (kind: FlowNodeKind) =>
    visibleNodes.filter(node => node.kind === kind).length + (kind === 'form' ? visibleForms.length : 0)

  const filesById = new Map((graph?.nodes ?? []).map(node => [node.id, node.file]))
  const usagesOf = (node: FlowNode) =>
    [...new Set((graph?.edges ?? []).flatMap(edge => (edge.target === node.id ? [filesById.get(edge.source)] : [])))].filter(
      (file): file is string => Boolean(file)
    )

  const updateParams = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setSearchParams(next, { replace: true })
  }

  const newFormFeature = feature ?? (project?.features.includes('demo') ? 'demo' : (project?.features[0] ?? 'demo'))
  const hasDirtyDraft = draft !== null && isDraftDirty(draft)
  const visibleSections = sections.filter(section => selectedSlug === allKinds || section.slug === selectedSlug)
  const total = sections.reduce((sum, section) => sum + countOf(section.kind), 0)
  // Sin búsqueda, la sección de formularios se muestra aunque esté vacía para ofrecer crear uno.
  const renderedSections = visibleSections.filter(section => countOf(section.kind) > 0 || (section.kind === 'form' && !query.trim()))

  const content = (
    <div className="flex flex-col gap-8 pt-6">
      {hasDirtyDraft && draft && visibleSections.some(section => section.kind === 'form') ? (
        <div className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning/8 px-4 py-3 sm:flex-row sm:items-center">
          <p className="flex min-w-0 flex-1 items-center gap-2 text-[13px] text-foreground">
            <DevIcon className="shrink-0 text-warning" name="info" size={16} />
            <span className="min-w-0">
              Formulario sin generar:{' '}
              <strong className="font-semibold">
                {draft.spec.title} · {draft.source ? `${draft.source.feature}/${draft.source.name}` : 'nuevo'}
              </strong>
            </span>
          </p>
          <div className="flex shrink-0 gap-2">
            <Button
              onPress={() => {
                if (!window.confirm('¿Descartar el borrador sin generar?')) return
                discardDraft(draft)
                setDraft(readDraft())
              }}
              size="sm"
              variant="ghost"
            >
              Descartar
            </Button>
            <Button onPress={() => navigate(devToolsPaths.formBuilder)} size="sm" variant="secondary">
              Continuar
            </Button>
          </div>
        </div>
      ) : null}

      {graph && project && renderedSections.length === 0 ? (
        <p className="py-6 text-center text-[13px] text-muted">
          {query.trim() ? `Ningún componente coincide con «${query.trim()}».` : 'No hay componentes de este tipo en la feature.'}
        </p>
      ) : null}

      {graph && project
        ? renderedSections.map(section => {
            const sectionNodes = visibleNodes.filter(node => node.kind === section.kind)
            const isForms = section.kind === 'form'

            return (
              <CatalogSection
                action={
                  isForms ? (
                    <Button
                      className="shrink-0"
                      onPress={() => navigate(`${devToolsPaths.formBuilder}?feature=${newFormFeature}`)}
                      size="sm"
                      variant="secondary"
                    >
                      <DevIcon name="add" size={16} />
                      Nuevo formulario
                    </Button>
                  ) : undefined
                }
                count={countOf(section.kind)}
                description={section.description}
                key={section.kind}
                title={section.title}
              >
                {isForms
                  ? visibleForms.map(summary =>
                      summary.spec ? (
                        <FormCard
                          key={`${summary.feature}/${summary.name}`}
                          onClone={() => navigate(`${devToolsPaths.formBuilder}?clonar=${summary.feature}/${summary.name}`)}
                          onDelete={() => setDeleting(summary)}
                          onEdit={() => navigate(`${devToolsPaths.formBuilder}?editar=${summary.feature}/${summary.name}`)}
                          summary={{ ...summary, spec: summary.spec }}
                        />
                      ) : (
                        <InvalidFormCard key={`${summary.feature}/${summary.name}`} summary={summary} />
                      )
                    )
                  : null}
                {sectionNodes.map(node => (
                  <ComponentCard key={node.id} node={node} usages={usagesOf(node)} />
                ))}
                {countOf(section.kind) === 0 ? <p className="text-[13px] text-muted">Aún no hay formularios en esta feature.</p> : null}
              </CatalogSection>
            )
          })
        : null}
    </div>
  )

  return (
    <div className="form-builder flex h-dvh flex-col bg-background text-foreground">
      <DevHeader title="Catálogo de componentes">
        <AppTooltip content="Volver a leer el código" placement="bottom">
          <Button
            aria-label="Volver a leer el código"
            className="text-muted hover:text-foreground"
            isIconOnly
            isPending={isLoading}
            onPress={load}
            size="sm"
            variant="ghost"
          >
            <DevIcon name="refresh" size={18} />
          </Button>
        </AppTooltip>
      </DevHeader>

      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-300 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-semibold tracking-[-0.01em] text-foreground">Componentes</h2>
            <p className="text-[13px] text-muted">
              Tablas, modales, formularios y actions de cada feature, con el código para usarlos. Las pantallas se enlazan desde la
              navegación; su recorrido está en el{' '}
              <Link className="text-accent hover:underline" to={devToolsPaths.flowMap}>
                mapa de flujo
              </Link>
              .
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="w-full sm:w-60">
              <SelectSetting
                isSearchable
                label="Feature"
                onChange={value => updateParams({ feature: value === allFeatures ? null : value })}
                options={[{ id: allFeatures, label: 'Todas' }, ...features.map(item => ({ id: item, label: item }))]}
                value={feature ?? allFeatures}
              />
            </div>
            <SearchField aria-label="Filtrar componentes" className="w-full sm:w-72" onChange={setQuery} value={query} variant="secondary">
              <SearchField.Group>
                <SearchField.SearchIcon />
                <SearchField.Input className="w-full" placeholder="Filtrar por nombre o archivo…" />
                <SearchField.ClearButton />
              </SearchField.Group>
            </SearchField>
          </div>

          {error ? (
            <Alert status="danger">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>El catálogo no puede hablar con el servidor de desarrollo</Alert.Title>
                <Alert.Description>{error} El catálogo requiere `bun run dev`; no funciona en un build.</Alert.Description>
              </Alert.Content>
            </Alert>
          ) : null}

          {(!graph || !project) && !error ? (
            <div className="flex items-center gap-2 py-10 text-[13px] text-muted">
              <Spinner size="sm" />
              Leyendo los componentes del código…
            </div>
          ) : null}

          {graph && project ? (
            <Tabs onSelectionChange={key => updateParams({ tipo: key === allKinds ? null : String(key) })} selectedKey={selectedSlug}>
              <Tabs.ListContainer className="overflow-x-auto [scrollbar-width:none]">
                <Tabs.List aria-label="Tipo de componente">
                  {[
                    { count: total, slug: allKinds, title: 'Todos' },
                    ...sections.map(section => ({ ...section, count: countOf(section.kind) })),
                  ].map(tab => (
                    <Tabs.Tab className="whitespace-nowrap" id={tab.slug} key={tab.slug}>
                      <Tabs.Indicator />
                      {tab.title} <span className="ml-1 tabular-nums text-muted">{tab.count}</span>
                    </Tabs.Tab>
                  ))}
                </Tabs.List>
              </Tabs.ListContainer>
              {[allKinds, ...sections.map(section => section.slug)].map(slug => (
                <Tabs.Panel className="p-0" id={slug} key={slug}>
                  {content}
                </Tabs.Panel>
              ))}
            </Tabs>
          ) : null}
        </div>
      </main>

      {deleting ? (
        <DeleteFormDialog
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            if (draft?.source?.feature === deleting.feature && draft.source.name === deleting.name) {
              clearDraft()
              setDraft(null)
            }
            setDeleting(null)
            load()
          }}
          summary={deleting}
        />
      ) : null}
    </div>
  )
}
