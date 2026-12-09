import './form-builder.css'
import { Alert, Drawer } from '@heroui/react'
import type { ReactNode } from 'react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useMediaQuery } from '@/shared/hooks/use-media-query'
import { toTitle } from '../feature-builder/core/defaults'
import { readMapReturn } from '../map-return'
import { devToolsPaths } from '../paths'
import { createEmptyFormSpec } from './core/field-catalog'
import type { FormBuilderProject } from './core/file-plan'
import { layoutTierMeta } from './core/layout'
import { builderActions, formBuilderStore, useBuilderSelector } from './state/form-builder.store'
import { isDraftDirty, readDraft, writeDraft } from './state/form-draft'
import { cloneFormSpec, removeItem } from './state/spec-operations'
import { BuilderCanvas } from './ui/builder-canvas'
import { BuilderToolbar } from './ui/builder-toolbar'
import { CatalogPanel } from './ui/catalog-panel'
import { CodePanel } from './ui/code-panel'
import { formBuilderApi } from './ui/form-builder-api'
import { InspectorPanel } from './ui/inspector-panel'
import { PreviewPanel } from './ui/preview-panel'
import { useSpecIssues } from './ui/spec-issues'
import { TierBar } from './ui/tier-bar'

function isTypingTarget(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
}

function useBuilderShortcuts() {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return
      const isModifier = event.metaKey || event.ctrlKey
      const key = event.key.toLowerCase()

      if (isModifier && key === 'z') {
        event.preventDefault()
        if (event.shiftKey) builderActions.redo()
        else builderActions.undo()
      } else if (isModifier && key === 'y') {
        event.preventDefault()
        builderActions.redo()
      } else if ((event.key === 'Delete' || event.key === 'Backspace') && !isModifier) {
        const { selectedId, view } = formBuilderStore.getSnapshot().context
        if (!selectedId || view !== 'design') return
        event.preventDefault()
        builderActions.edit(spec => removeItem(spec, selectedId), { selectedId: null })
      } else if (event.key === 'Escape') {
        builderActions.select(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])
}

function DesignView({ issueIds }: { issueIds: ReadonlySet<string> }) {
  const spec = useBuilderSelector(context => context.spec)
  const selectedId = useBuilderSelector(context => context.selectedId)
  const tier = useBuilderSelector(context => context.tier)

  return (
    <>
      <TierBar />
      <div
        className="mx-auto w-full rounded-2xl border border-separator bg-content1 shadow-[0_1px_2px_0_rgb(0_0_0/0.04)] transition-[max-width] duration-200 ease-out"
        style={{ maxWidth: layoutTierMeta[tier].previewWidth }}
      >
        <button
          aria-label="Editar los ajustes del formulario"
          className={`block w-full rounded-t-2xl border-b border-separator px-4 py-5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/60 sm:px-8 sm:py-6 ${
            selectedId === null ? 'bg-primary/4' : 'hover:bg-default/40'
          }`}
          onClick={() => builderActions.select(null)}
          type="button"
        >
          <span className="block text-xl font-semibold tracking-[-0.01em] text-foreground">{spec.title}</span>
          {spec.description ? <span className="mt-1 block text-sm text-muted">{spec.description}</span> : null}
        </button>
        <div className="px-2 pb-4 pt-6 sm:px-6">
          <BuilderCanvas issuePaths={issueIds} />
        </div>
        <div className="flex justify-end gap-2 border-t border-separator px-4 py-4 sm:px-8">
          <span className="inline-flex h-9 items-center rounded-(--radius) bg-primary px-4 text-sm font-medium text-primary-foreground opacity-80">
            {spec.submitLabel}
          </span>
        </div>
      </div>
    </>
  )
}

function PanelDrawer({
  children,
  isOpen,
  placement,
  title,
}: {
  children: ReactNode
  isOpen: boolean
  placement: 'left' | 'right'
  title: string
}) {
  return (
    <Drawer.Backdrop isOpen={isOpen} onOpenChange={open => (open ? null : builderActions.setOpenPanel(null))}>
      <Drawer.Content placement={placement}>
        <Drawer.Dialog aria-label={title} className="flex h-full w-90 flex-col gap-0 p-0">
          <Drawer.Header className="flex shrink-0 flex-row items-center justify-between border-b border-separator px-4 py-3">
            <Drawer.Heading className="text-left text-[15px] font-semibold">{title}</Drawer.Heading>
            <Drawer.CloseTrigger />
          </Drawer.Header>
          <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        </Drawer.Dialog>
      </Drawer.Content>
    </Drawer.Backdrop>
  )
}

export function FormBuilderPage() {
  const spec = useBuilderSelector(context => context.spec)
  const savedSpec = useBuilderSelector(context => context.savedSpec)
  const source = useBuilderSelector(context => context.source)
  const view = useBuilderSelector(context => context.view)
  const openPanel = useBuilderSelector(context => context.openPanel)
  const issues = useSpecIssues(spec)
  const isCatalogDocked = useMediaQuery('(min-width: 1280px)')
  const isInspectorDocked = useMediaQuery('(min-width: 1024px)')
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [mapReturn] = useState(() => readMapReturn(searchParams.get('volver')))
  const [project, setProject] = useState<FormBuilderProject | null>(null)
  const [projectError, setProjectError] = useState<string | null>(null)
  const isDirty = useMemo(() => (savedSpec ? JSON.stringify(spec) !== JSON.stringify(savedSpec) : spec.items.length > 0), [spec, savedSpec])

  useBuilderShortcuts()

  const loadProject = useCallback(() => {
    formBuilderApi
      .loadProject()
      .then(nextProject => {
        setProject(nextProject)
        setProjectError(null)
      })
      .catch((error: unknown) => setProjectError(error instanceof Error ? error.message : String(error)))
  }, [])

  // Parámetros de entrada: `?editar=<feature>/<nombre>` y `?clonar=<feature>/<nombre>` desde el catálogo de componentes y
  // el mapa de flujo, `?feature=…` para uno nuevo y `?feature=…&nombre=…` para el formulario de un CRUD del generador.
  // StrictMode monta dos veces en desarrollo: la referencia evita repetir la carga y la confirmación.
  const hasLoadedInitialSpec = useRef(false)

  // biome-ignore lint/correctness/useExhaustiveDependencies: los parámetros iniciales se leen una sola vez.
  useEffect(() => {
    loadProject()
    builderActions.setTier(window.innerWidth < 768 ? 'base' : window.innerWidth < 1280 ? 'md' : 'lg')
    if (hasLoadedInitialSpec.current) return
    hasLoadedInitialSpec.current = true

    const draft = readDraft()
    const presetFeature = searchParams.get('feature')
    const presetName = searchParams.get('nombre')
    const [editFeature, editName] = searchParams.get('editar')?.split('/') ?? []
    const [cloneFeature, cloneName] = searchParams.get('clonar')?.split('/') ?? []
    const isRequested = Boolean((editFeature && editName) || (cloneFeature && cloneName) || presetFeature)
    const canReplace =
      isRequested && (draft === null || !isDraftDirty(draft) || window.confirm('Hay un borrador sin generar. ¿Quieres descartarlo?'))
    const showError = (error: unknown) => setProjectError(error instanceof Error ? error.message : String(error))

    if (canReplace && editFeature && editName) {
      formBuilderApi
        .loadSpec(editFeature, editName)
        .then(result => builderActions.load(result.spec, { feature: editFeature, name: editName }))
        .catch(showError)
    } else if (canReplace && cloneFeature && cloneName) {
      Promise.all([formBuilderApi.loadSpec(cloneFeature, cloneName), formBuilderApi.loadProject()])
        .then(([result, nextProject]) => {
          const takenNames = new Set(nextProject.forms.filter(form => form.feature === cloneFeature).map(form => form.name))
          builderActions.load(cloneFormSpec(result.spec, takenNames), null)
        })
        .catch(showError)
    } else if (canReplace && presetFeature && presetName) {
      const spec = createEmptyFormSpec(presetFeature)
      // Sin action propia: el CRUD envía el formulario con su action de guardado.
      builderActions.load(
        { ...spec, action: { ...spec.action, enabled: false, name: `submit-${presetName}` }, name: presetName, title: toTitle(presetName) },
        null
      )
    } else if (canReplace && presetFeature) {
      builderActions.load(createEmptyFormSpec(presetFeature), null)
    } else if (draft) {
      builderActions.load(draft.spec, draft.source, draft.savedSpec)
    } else {
      builderActions.load(createEmptyFormSpec('demo'), null)
    }

    if (searchParams.size > 0) setSearchParams({}, { replace: true })
  }, [loadProject])

  useEffect(() => {
    const timer = window.setTimeout(() => writeDraft({ savedSpec, source, spec }), 400)
    return () => window.clearTimeout(timer)
  }, [spec, savedSpec, source])

  return (
    <div className="form-builder flex h-dvh flex-col bg-background text-foreground">
      <BuilderToolbar
        backLabel={mapReturn ? 'Volver al mapa de flujo' : 'Volver a los formularios'}
        isDirty={isDirty}
        issueMessages={issues.messages}
        onBack={() => navigate(mapReturn ?? `${devToolsPaths.componentCatalog}?tipo=formularios`)}
        showCatalogButton={!isCatalogDocked && view === 'design'}
        showInspectorButton={!isInspectorDocked && view !== 'code'}
      />

      {projectError ? (
        <div className="border-b border-separator bg-content1 p-3">
          <Alert status="danger">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>El editor no puede hablar con el servidor de desarrollo</Alert.Title>
              <Alert.Description>{projectError} El editor requiere `bun run dev`; no funciona en un build.</Alert.Description>
            </Alert.Content>
          </Alert>
        </div>
      ) : null}

      <div
        className="grid min-h-0 flex-1"
        style={{
          gridTemplateColumns: [
            view === 'design' && isCatalogDocked ? '264px' : null,
            'minmax(0, 1fr)',
            view !== 'code' && isInspectorDocked ? '360px' : null,
          ]
            .filter(Boolean)
            .join(' '),
        }}
      >
        {view === 'design' && isCatalogDocked ? <CatalogPanel project={project} /> : null}

        {view === 'code' ? (
          <CodePanel hasIssues={issues.messages.length > 0} onApplied={() => (mapReturn ? navigate(mapReturn) : loadProject())} />
        ) : (
          <main className="min-h-0 overflow-y-auto px-3 pb-8 sm:px-6 md:px-8">
            {view === 'design' ? <DesignView issueIds={issues.itemIds} /> : <PreviewPanel />}
          </main>
        )}

        {view !== 'code' && isInspectorDocked ? <InspectorPanel issues={issues} project={project} /> : null}
      </div>

      {!isCatalogDocked ? (
        <PanelDrawer isOpen={openPanel === 'catalog'} placement="left" title="Agregar campos">
          <CatalogPanel className="border-r-0" onItemAdded={() => builderActions.setOpenPanel(null)} project={project} />
        </PanelDrawer>
      ) : null}

      {!isInspectorDocked ? (
        <PanelDrawer isOpen={openPanel === 'inspector'} placement="right" title="Propiedades">
          <InspectorPanel className="border-l-0" issues={issues} project={project} />
        </PanelDrawer>
      ) : null}
    </div>
  )
}
