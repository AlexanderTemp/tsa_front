import { Alert, Button, Chip } from '@heroui/react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { appToast } from '@/shared/ui/toast/app-toast'
import { DevHeader } from '../../dev-header'
import type { FormFilePlan } from '../../form-builder/core/file-plan'
import { toCamelCase } from '../../form-builder/core/naming'
import { DevIcon } from '../../form-builder/ui/dev-icon'
import { SegmentedSetting, SettingsGroup, TextSetting } from '../../form-builder/ui/inspector-controls'
import { createBlock, renameBlock, renameFeature } from '../core/defaults'
import {
  type FeatureBuilderProject,
  type GenerationRequest,
  type GeneratorBlock,
  type GeneratorBlockKind,
  generationRequestSchema,
  routeAccessValues,
  routeShellValues,
} from '../core/generator-options'
import { BlockForm, type ListActionCandidate } from './block-forms'
import { featureBuilderApi } from './feature-builder-api'
import { FeatureChips, FeatureStats } from './features-list'
import { PlanPreview } from './plan-preview'
import { AccessSetting, NavigationSettings } from './settings'

const blockKinds: Array<{ description: string; generates: string[]; kind: GeneratorBlockKind; label: string }> = [
  {
    description: 'Una pantalla nueva con su ruta y, si se quiere, un item en la navegación.',
    generates: ['Componente de página', 'Ruta en paths', 'Registro en el manifest'],
    kind: 'page',
    label: 'Página',
  },
  {
    description: 'Administra un recurso del backend: tabla paginada, alta y edición en un modal, activar e inactivar y eliminar.',
    generates: ['Tabla remota', 'Formulario y modal', 'Servicio y server actions', 'Contratos tipados'],
    kind: 'crud',
    label: 'CRUD',
  },
  {
    description: 'Pantalla de consulta: carga los datos con una action y los muestra en una tabla con detalle en un modal.',
    generates: ['Action de carga', 'Tabla', 'Modal de detalle', 'Workspace'],
    kind: 'resource',
    label: 'Recurso',
  },
  {
    description: 'Lógica en el servidor con su entrada validada. Puede llamar a un endpoint del backend con sus tipos.',
    generates: ['Schema de entrada', 'Contrato', 'Server action', 'Helper de cliente'],
    kind: 'action',
    label: 'Action',
  },
  {
    description: 'Un modal registrado en el host global, que se abre desde cualquier pantalla con su helper.',
    generates: ['Componente del modal', 'Helper para abrirlo'],
    kind: 'modal',
    label: 'Modal',
  },
  {
    description:
      'Tabla con búsqueda, orden y paginación sobre una action que lista desde el backend, con las columnas del contrato, o sobre datos de ejemplo.',
    generates: ['Componente de tabla', 'Carga paginada desde la action'],
    kind: 'table',
    label: 'Tabla',
  },
]

const blockLabel = (kind: GeneratorBlockKind) => blockKinds.find(entry => entry.kind === kind)?.label ?? kind

const accessOptions = routeAccessValues.map(id => ({ id, label: { guest: 'Invitados', protected: 'Con sesión', public: 'Pública' }[id] }))
const shellOptions = routeShellValues.map(id => ({ id, label: { none: 'Sin shell', settings: 'Ajustes', workspace: 'Workspace' }[id] }))

function blockSummary(block: GeneratorBlock) {
  switch (block.kind) {
    case 'page':
      return block.options.route
    case 'crud':
      return `${block.options.endpoint} · ${block.options.columns.length} columnas`
    case 'action':
      return block.options.access === 'public' ? 'Pública' : 'Protegida'
    default:
      return block.options.title
  }
}

type GeneratedResult = { routes: Array<{ label: string; path: string }>; target: string; written: string[] }

// Generar suele cambiar las rutas y Vite recarga la página: el resultado se guarda para mostrarlo después.
const resultStorageKey = 'adas-feature-builder-result'

function rememberResult(result: GeneratedResult) {
  try {
    sessionStorage.setItem(resultStorageKey, JSON.stringify(result))
  } catch {
    // Sin almacenamiento, el resultado solo se pierde si la página se recarga.
  }
}

function forgetResult() {
  try {
    sessionStorage.removeItem(resultStorageKey)
  } catch {}
}

function readResult(target: string): GeneratedResult | null {
  try {
    const result = JSON.parse(sessionStorage.getItem(resultStorageKey) ?? 'null') as GeneratedResult | null
    return result?.target === target ? result : null
  } catch {
    return null
  }
}

function generatedRoutes(request: GenerationRequest) {
  return [
    ...(request.feature ? [{ label: request.feature.title, path: request.feature.route }] : []),
    ...request.blocks.flatMap(block => {
      if (block.kind === 'page') return [{ label: block.options.title, path: block.options.route }]
      if (block.kind === 'crud' && block.options.page) return [{ label: block.options.page.title, path: block.options.page.route }]
      return []
    }),
  ]
}

type GeneratorViewProps = {
  backLabel: string
  initialRequest: GenerationRequest
  onBack: () => void
  onGenerated: (target: string) => void
  project: FeatureBuilderProject
}

export function GeneratorView({ backLabel, initialRequest, onBack, onGenerated, project }: GeneratorViewProps) {
  const [request, setRequest] = useState(initialRequest)
  const [expandedId, setExpandedId] = useState<string | null>(initialRequest.blocks[0]?.id ?? null)
  const [plan, setPlan] = useState<FormFilePlan | null>(null)
  const [planError, setPlanError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isApplying, setIsApplying] = useState(false)
  const [generated, setGenerated] = useState(() => readResult(initialRequest.target))
  const featureSummary = project.features.find(feature => feature.name === request.target) ?? null
  const listActions: ListActionCandidate[] = [
    ...project.listActions
      .filter(action => action.feature === request.target)
      .map(({ endpoint, key }) => ({ endpoint, isNew: false, key })),
    ...request.blocks.flatMap(block => {
      const endpoint = block.kind === 'action' ? block.options.endpoint : undefined
      return endpoint && project.endpoints.some(option => option.key === endpoint && option.listColumns)
        ? [{ endpoint, isNew: true, key: toCamelCase(block.options.name) }]
        : []
    }),
  ]

  const validation = useMemo(() => {
    const result = generationRequestSchema.safeParse(request)
    const issues = new Map<string, string>()
    if (!result.success) {
      for (const issue of result.error.issues) {
        const key = issue.path.join('.')
        if (!issues.has(key)) issues.set(key, issue.message)
      }
    }
    if (request.feature && project.features.some(feature => feature.name === request.feature?.name)) {
      issues.set('feature.name', 'Ya existe una feature con ese nombre.')
    }
    return issues
  }, [request, project.features])

  const issueFor = (prefix: string) => (path: string) => validation.get(`${prefix}${path}`)
  const firstIssue = validation.size > 0 ? [...validation.values()][0] : null

  useEffect(() => {
    if (validation.size > 0) {
      setPlan(null)
      setPlanError(null)
      return
    }

    let isCurrent = true
    setIsLoading(true)
    const timer = window.setTimeout(() => {
      featureBuilderApi
        .plan(request)
        .then(nextPlan => {
          if (!isCurrent) return
          setPlan(nextPlan)
          setPlanError(null)
        })
        .catch((error: unknown) => {
          if (!isCurrent) return
          setPlan(null)
          setPlanError(error instanceof Error ? error.message : String(error))
        })
        .finally(() => {
          if (isCurrent) setIsLoading(false)
        })
    }, 400)

    return () => {
      isCurrent = false
      window.clearTimeout(timer)
    }
  }, [request, validation])

  const updateBlock = (next: GeneratorBlock) =>
    setRequest(current => ({ ...current, blocks: current.blocks.map(block => (block.id === next.id ? next : block)) }))

  const addBlock = (kind: GeneratorBlockKind) => {
    const taken = new Set(request.blocks.filter(block => block.kind === kind).map(block => block.options.name))
    const block = createBlock(kind, request.target || 'feature', crypto.randomUUID(), taken)
    forgetResult()
    setGenerated(null)
    setRequest(current => ({ ...current, blocks: [...current.blocks, block] }))
    setExpandedId(block.id)
  }

  const apply = async () => {
    if (!plan) return
    setIsApplying(true)

    try {
      const expectedHashes = Object.fromEntries(plan.files.map(file => [file.path, file.beforeHash]))
      const result = await featureBuilderApi.apply(request, expectedHashes)
      const generatedResult = { routes: generatedRoutes(request), target: request.target, written: result.written }
      appToast.success(`Se escribieron ${result.written.length} archivos.`)
      rememberResult(generatedResult)
      setGenerated(generatedResult)
      setRequest({ blocks: [], feature: null, target: request.target })
      setPlan(null)
      onGenerated(request.target)
    } catch (error) {
      setPlanError(error instanceof Error ? error.message : String(error))
    } finally {
      setIsApplying(false)
    }
  }

  return (
    <div className="form-builder flex h-dvh flex-col bg-background text-foreground">
      <DevHeader
        onBack={{ label: backLabel, onPress: onBack }}
        title={request.feature || !featureSummary ? 'Nueva feature' : `Agregar a ${featureSummary.title ?? featureSummary.name}`}
      />

      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-[minmax(360px,440px)_minmax(0,1fr)] lg:grid-rows-1">
        <aside className="min-h-0 overflow-y-auto border-b border-separator bg-background lg:border-b-0 lg:border-r">
          {request.feature ? (
            <SettingsGroup title="Feature">
              <TextSetting
                description="kebab-case; nombre de la carpeta en src/features."
                error={validation.get('feature.name')}
                isMonospace
                label="Nombre"
                onChange={name =>
                  setRequest(current => ({ ...current, feature: current.feature && renameFeature(current.feature, name), target: name }))
                }
                value={request.feature.name}
              />
              <TextSetting
                error={validation.get('feature.title')}
                label="Título"
                onChange={title => setRequest(current => ({ ...current, feature: current.feature && { ...current.feature, title } }))}
                value={request.feature.title}
              />
              <TextSetting
                error={validation.get('feature.route')}
                isMonospace
                label="Ruta"
                onChange={route => setRequest(current => ({ ...current, feature: current.feature && { ...current.feature, route } }))}
                value={request.feature.route}
              />
              <SegmentedSetting
                label="Acceso"
                onChange={access => setRequest(current => ({ ...current, feature: current.feature && { ...current.feature, access } }))}
                options={accessOptions}
                value={request.feature.access}
              />
              <SegmentedSetting
                label="Shell"
                onChange={shell =>
                  setRequest(current => ({
                    ...current,
                    feature: current.feature && {
                      ...current.feature,
                      navigation: shell === 'none' ? null : current.feature.navigation,
                      shell,
                    },
                  }))
                }
                options={shellOptions}
                value={request.feature.shell}
              />
              {request.feature.shell !== 'none' ? (
                <NavigationSettings
                  issue={issueFor('feature.')}
                  onChange={navigation =>
                    setRequest(current => ({ ...current, feature: current.feature && { ...current.feature, navigation } }))
                  }
                  prefix="navigation"
                  sections={project.sections}
                  value={request.feature.navigation}
                />
              ) : null}
              <AccessSetting
                onChange={access => setRequest(current => ({ ...current, feature: current.feature && { ...current.feature, ...access } }))}
                value={request.feature}
              />
            </SettingsGroup>
          ) : featureSummary ? (
            <section className="flex flex-col gap-3 px-3 py-4">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <DevIcon name="folder" size={20} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[16px] font-semibold text-foreground">{featureSummary.title ?? featureSummary.name}</p>
                  <p className="truncate font-mono text-[12px] text-muted">src/features/{featureSummary.name}</p>
                </div>
              </div>
              <FeatureChips feature={featureSummary} />
              <FeatureStats feature={featureSummary} />
            </section>
          ) : null}

          <section className="flex flex-col gap-3 border-t border-separator px-3 py-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted">Bloques</h2>
              <span className="text-[12px] text-muted">
                {request.blocks.length === 0 ? 'Ninguno todavía' : `${request.blocks.length} en esta generación`}
              </span>
            </div>

            <ul className="flex flex-col gap-2">
              {request.blocks.map((block, index) => {
                const isExpanded = expandedId === block.id
                const prefix = `blocks.${index}.options.`
                const hasIssues = [...validation.keys()].some(key => key.startsWith(`blocks.${index}.`))

                return (
                  <li className="rounded-xl border border-separator bg-content1" key={block.id}>
                    <div className="flex items-center gap-2 px-3 py-2.5">
                      <button
                        aria-expanded={isExpanded}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
                        onClick={() => setExpandedId(isExpanded ? null : block.id)}
                        type="button"
                      >
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-separator text-muted">
                          <DevIcon name={`block:${block.kind}`} size={16} />
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5 text-[13px] font-medium text-foreground">
                            {blockLabel(block.kind)}
                            <span className="truncate font-mono text-[12px] font-normal text-muted">{block.options.name}</span>
                            {hasIssues ? <DevIcon className="shrink-0 text-danger" name="danger" size={14} /> : null}
                          </span>
                          <span className="block truncate text-[12px] text-muted">{blockSummary(block)}</span>
                        </span>
                        <DevIcon
                          className={`ml-auto shrink-0 text-muted transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                          name="chevronDown"
                          size={15}
                        />
                      </button>
                      <Button
                        aria-label={`Quitar ${blockLabel(block.kind)} ${block.options.name}`}
                        className="text-muted hover:text-danger"
                        isIconOnly
                        onPress={() =>
                          setRequest(current => ({ ...current, blocks: current.blocks.filter(candidate => candidate.id !== block.id) }))
                        }
                        size="sm"
                        variant="ghost"
                      >
                        <DevIcon name="remove" size={15} />
                      </Button>
                    </div>
                    {isExpanded ? (
                      <div className="flex flex-col gap-4 border-t border-separator px-3 py-3">
                        <BlockForm
                          actionKeys={project.actionKeys}
                          block={block}
                          crudResources={project.crudResources}
                          endpoints={project.endpoints}
                          feature={request.feature ? null : featureSummary}
                          issue={path => validation.get(`${prefix}${path}`)}
                          listActions={listActions}
                          onChange={updateBlock}
                          onRename={name => updateBlock(renameBlock(block, request.target, name))}
                          sections={project.sections}
                        />
                      </div>
                    ) : null}
                  </li>
                )
              })}
            </ul>

            {!request.feature && request.blocks.length === 0 ? (
              <p className="text-[12.5px] text-muted">Elige un bloque del catálogo para empezar.</p>
            ) : (
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {blockKinds.map(entry => (
                  <button
                    className="flex items-center gap-2 rounded-xl border border-dashed border-separator px-2.5 py-2 text-left text-[12.5px] text-muted outline-none transition-colors hover:border-primary/40 hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/60"
                    key={entry.kind}
                    onClick={() => addBlock(entry.kind)}
                    title={entry.description}
                    type="button"
                  >
                    <DevIcon name={`block:${entry.kind}`} size={15} />
                    {entry.label}
                  </button>
                ))}
              </div>
            )}
          </section>
        </aside>

        <main className="min-h-0">
          {generated && request.blocks.length === 0 ? (
            <div className="mx-auto flex max-w-xl flex-col gap-4 p-6">
              <Alert status="success">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Title>Se generaron {generated.written.length} archivos</Alert.Title>
                  <Alert.Description>Los registros de rutas, modales y actions ya se regeneraron.</Alert.Description>
                </Alert.Content>
              </Alert>
              {generated.routes.length > 0 ? (
                <div className="flex flex-col gap-1.5">
                  <p className="text-[12px] font-medium text-muted">Abrir</p>
                  {generated.routes.map(route => (
                    <Link
                      className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] text-foreground hover:bg-default"
                      key={route.path}
                      target="_blank"
                      to={route.path}
                    >
                      <DevIcon className="text-muted" name="open" size={14} />
                      {route.label}
                      <span className="font-mono text-[12px] text-muted">{route.path}</span>
                    </Link>
                  ))}
                </div>
              ) : null}
              <ul className="flex flex-col gap-0.5 font-mono text-[12px] text-muted">
                {generated.written.map(file => (
                  <li key={file}>{file}</li>
                ))}
              </ul>
              <p className="text-[13px] text-muted">Agrega más bloques a la feature desde el panel o vuelve a la lista.</p>
            </div>
          ) : !request.feature && request.blocks.length === 0 ? (
            <div className="h-full overflow-y-auto">
              <div className="mx-auto flex w-full max-w-230 flex-col gap-5 p-4 sm:p-6">
                <div className="flex flex-col gap-1">
                  <h2 className="text-[18px] font-semibold text-foreground">
                    ¿Qué quieres agregar a {featureSummary?.title ?? 'la feature'}?
                  </h2>
                  <p className="text-[13px] leading-5 text-muted">
                    Cada bloque genera los archivos del framework ya conectados entre sí. Se pueden combinar varios en una misma generación;
                    antes de escribir se muestra el diff de cada archivo.
                  </p>
                </div>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {blockKinds.map(entry => (
                    <li key={entry.kind}>
                      <button
                        className="flex h-full w-full flex-col gap-3 rounded-2xl border border-separator bg-content1 p-4 text-left outline-none transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary/60"
                        onClick={() => addBlock(entry.kind)}
                        type="button"
                      >
                        <span className="flex items-center gap-3">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                            <DevIcon name={`block:${entry.kind}`} size={20} />
                          </span>
                          <span className="text-[15px] font-semibold text-foreground">{entry.label}</span>
                          <DevIcon className="ml-auto shrink-0 text-muted" name="add" size={18} />
                        </span>
                        <span className="text-[12.5px] leading-5 text-muted">{entry.description}</span>
                        <span className="mt-auto flex flex-wrap gap-1.5">
                          {entry.generates.map(item => (
                            <Chip key={item} size="sm" variant="soft">
                              {item}
                            </Chip>
                          ))}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <PlanPreview
              error={planError}
              isApplying={isApplying}
              isLoading={isLoading}
              onApply={() => void apply()}
              plan={plan}
              validationMessage={firstIssue}
            />
          )}
        </main>
      </div>
    </div>
  )
}
