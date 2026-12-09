import { Alert, Button, Chip, Spinner, ToggleButton, ToggleButtonGroup } from '@heroui/react'
import hljs from 'highlight.js/lib/core'
import json from 'highlight.js/lib/languages/json'
import typescript from 'highlight.js/lib/languages/typescript'
import { useEffect, useMemo, useState } from 'react'
import { appToast } from '@/shared/ui/toast/app-toast'
import type { FormFilePlan, PlannedFile, PlannedFileStatus } from '../core/file-plan'
import { type DiffLine, diffLines } from '../core/line-diff'
import { getFormNames } from '../core/naming'
import { builderActions, useBuilderSelector } from '../state/form-builder.store'
import { DevIcon } from './dev-icon'
import { formBuilderApi } from './form-builder-api'

hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('json', json)

export const statusMeta: Record<PlannedFileStatus, { color: 'success' | 'warning' | 'danger' | 'default'; label: string }> = {
  create: { color: 'success', label: 'Nuevo' },
  delete: { color: 'danger', label: 'Se elimina' },
  unchanged: { color: 'default', label: 'Sin cambios' },
  update: { color: 'warning', label: 'Modificado' },
}

/** hljs escapa el HTML de entrada, así que el resultado es seguro para insertarlo. */
export function highlight(line: string, path: string) {
  return hljs.highlight(line, { ignoreIllegals: true, language: path.endsWith('.json') ? 'json' : 'typescript' }).value
}

// `id` sale de la posición en el diff: es la identidad de cada línea, porque el texto puede repetirse.
type Row = { id: string; kind: 'line'; line: DiffLine; number: number | null } | { count: number; id: string; kind: 'gap' }

function buildRows(lines: DiffLine[], context = 3): Row[] {
  const isChanged = lines.map(line => line.kind !== 'unchanged')
  const rows: Row[] = []
  let afterNumber = 0
  let hidden = 0

  lines.forEach((line, index) => {
    if (line.kind !== 'removed') afterNumber += 1
    const nearChange = isChanged.slice(Math.max(0, index - context), index + context + 1).some(Boolean)

    if (!nearChange) {
      hidden += 1
      return
    }

    if (hidden > 0) {
      rows.push({ count: hidden, id: `gap-${index}`, kind: 'gap' })
      hidden = 0
    }

    rows.push({ id: `line-${index}`, kind: 'line', line, number: line.kind === 'removed' ? null : afterNumber })
  })

  if (hidden > 0) rows.push({ count: hidden, id: 'gap-end', kind: 'gap' })
  return rows
}

export function FileView({ file, mode }: { file: PlannedFile; mode: 'diff' | 'file' }) {
  const rows = useMemo<Row[]>(() => {
    if (file.status === 'delete') {
      return file.before
        .split('\n')
        .map((text, index) => ({ id: `line-${index}`, kind: 'line', line: { kind: 'removed', text }, number: null }))
    }

    if (mode === 'file' || file.status === 'create') {
      return file.after
        .split('\n')
        .map((text, index) => ({ id: `line-${index}`, kind: 'line', line: { kind: 'unchanged', text }, number: index + 1 }))
    }

    return buildRows(diffLines(file.before, file.after))
  }, [file, mode])

  if (mode === 'diff' && file.status === 'unchanged') {
    return <p className="p-6 text-sm text-muted">El archivo ya coincide con el spec.</p>
  }

  return (
    <div className="dev-code min-w-max py-2 font-mono text-[12.5px] leading-5">
      {rows.map(row =>
        row.kind === 'gap' ? (
          <div className="my-1 bg-default/60 px-4 py-0.5 text-[11.5px] text-muted" key={row.id}>
            ··· {row.count} {row.count === 1 ? 'línea sin cambios' : 'líneas sin cambios'}
          </div>
        ) : (
          <div
            className={`flex pr-6 ${row.line.kind === 'added' && file.status !== 'create' ? 'bg-success/12' : row.line.kind === 'removed' ? 'bg-danger/12' : ''}`}
            key={row.id}
          >
            <span className="w-12 shrink-0 select-none pr-3 text-right text-muted/70">{row.number ?? ''}</span>
            <span className="w-4 shrink-0 select-none text-muted">
              {row.line.kind === 'added' && file.status !== 'create' ? '+' : row.line.kind === 'removed' ? '−' : ''}
            </span>
            {/* biome-ignore lint/security/noDangerouslySetInnerHtml: hljs escapa el contenido antes de agregar las marcas de color. */}
            <span className="whitespace-pre" dangerouslySetInnerHTML={{ __html: highlight(row.line.text, file.path) || ' ' }} />
          </div>
        )
      )}
    </div>
  )
}

export function CodePanel({ hasIssues, onApplied }: { hasIssues: boolean; onApplied: () => void }) {
  const spec = useBuilderSelector(context => context.spec)
  const source = useBuilderSelector(context => context.source)
  const { formName } = getFormNames(spec)
  // Cambiar feature o nombre no mueve los archivos: genera otro formulario y deja el anterior.
  const renamedFrom = source && (source.feature !== spec.feature || source.name !== formName) ? source : null
  const [plan, setPlan] = useState<FormFilePlan | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isApplying, setIsApplying] = useState(false)
  const [selectedPath, setSelectedPath] = useState<string | null>(null)
  const [mode, setMode] = useState<'diff' | 'file'>('diff')
  const [refreshToken, setRefreshToken] = useState(0)

  // biome-ignore lint/correctness/useExhaustiveDependencies: refreshToken fuerza un nuevo plan después de aplicar.
  useEffect(() => {
    if (hasIssues) {
      setPlan(null)
      return
    }

    let isCurrent = true
    setIsLoading(true)
    const timer = window.setTimeout(() => {
      formBuilderApi
        .plan(spec)
        .then(nextPlan => {
          if (!isCurrent) return
          setPlan(nextPlan)
          setError(null)
        })
        .catch((planError: unknown) => {
          if (isCurrent) setError(planError instanceof Error ? planError.message : String(planError))
        })
        .finally(() => {
          if (isCurrent) setIsLoading(false)
        })
    }, 300)

    return () => {
      isCurrent = false
      window.clearTimeout(timer)
    }
  }, [spec, hasIssues, refreshToken])

  const files = plan?.files ?? []
  const selectedFile = files.find(file => file.path === selectedPath) ?? files.find(file => file.status !== 'unchanged') ?? files[0]
  const pendingCount = files.filter(file => file.status !== 'unchanged').length

  const apply = async () => {
    if (!plan) return
    setIsApplying(true)

    try {
      const expectedHashes = Object.fromEntries(plan.files.map(file => [file.path, file.beforeHash]))
      const result = await formBuilderApi.apply(spec, expectedHashes)
      appToast.success(`Se escribieron ${result.written.length} archivos.`)
      builderActions.markSaved(spec, { feature: spec.feature, name: formName })
      onApplied()
      setRefreshToken(token => token + 1)
    } catch (applyError) {
      setError(applyError instanceof Error ? applyError.message : String(applyError))
    } finally {
      setIsApplying(false)
    }
  }

  if (hasIssues) {
    return (
      <div className="mx-auto max-w-xl p-6">
        <Alert status="warning">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>El spec tiene problemas</Alert.Title>
            <Alert.Description>
              Corrige los campos marcados en el lienzo o en el inspector para ver el código que se generará.
            </Alert.Description>
          </Alert.Content>
        </Alert>
      </div>
    )
  }

  return (
    <div className="grid h-full min-h-0 grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[minmax(240px,300px)_minmax(0,1fr)] lg:grid-rows-1">
      <div className="flex min-h-0 flex-col border-b border-separator bg-content1 lg:border-b-0 lg:border-r">
        <div className="flex flex-col gap-3 border-b border-separator p-3 sm:p-4">
          <Button
            className="w-full"
            isDisabled={!plan || pendingCount === 0 || isLoading}
            isPending={isApplying}
            onPress={() => void apply()}
          >
            <DevIcon name="apply" size={16} />
            {pendingCount === 0 ? 'Todo generado' : `Generar ${pendingCount} ${pendingCount === 1 ? 'archivo' : 'archivos'}`}
          </Button>
          <p className="hidden text-[12px] leading-4 text-muted sm:block">
            Se escriben con el formato de Biome. Si un archivo cambia en disco después de esta vista, se pedirá revisarla de nuevo.
          </p>
        </div>
        <ul className="flex min-h-0 flex-1 gap-1 overflow-x-auto p-2 lg:flex-col lg:overflow-y-auto">
          {files.map(file => (
            <li className="w-56 shrink-0 lg:w-auto" key={file.path}>
              <button
                aria-current={file.path === selectedFile?.path ? 'true' : undefined}
                className={`flex w-full flex-col gap-1 rounded-lg px-2.5 py-2 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/60 ${
                  file.path === selectedFile?.path ? 'bg-default' : 'hover:bg-default/60'
                }`}
                onClick={() => setSelectedPath(file.path)}
                type="button"
              >
                <span className="flex items-center gap-2">
                  <span className="min-w-0 truncate text-[13px] font-medium text-foreground">{file.path.split('/').at(-1)}</span>
                  <Chip className="ml-auto shrink-0" color={statusMeta[file.status].color} size="sm" variant="soft">
                    {statusMeta[file.status].label}
                  </Chip>
                </span>
                <span className="truncate font-mono text-[11px] text-muted">{file.path}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex min-h-0 flex-col">
        <div className="flex shrink-0 items-center gap-3 border-b border-separator bg-content1 px-4 py-2">
          <span className="min-w-0 truncate font-mono text-[12.5px] text-foreground">
            {selectedFile?.path ?? 'Generando vista previa…'}
          </span>
          {isLoading ? <Spinner size="sm" /> : null}
          <ToggleButtonGroup
            aria-label="Modo de vista"
            className="ml-auto"
            disallowEmptySelection
            onSelectionChange={keys => setMode(([...keys][0] as 'diff' | 'file') ?? 'diff')}
            selectedKeys={[mode]}
            selectionMode="single"
            size="sm"
          >
            <ToggleButton id="diff">Cambios</ToggleButton>
            <ToggleButton id="file">
              <ToggleButtonGroup.Separator />
              Archivo
            </ToggleButton>
          </ToggleButtonGroup>
        </div>
        {error ? (
          <div className="p-4">
            <Alert status="danger">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>No se pudo preparar la generación</Alert.Title>
                <Alert.Description>{error}</Alert.Description>
              </Alert.Content>
            </Alert>
          </div>
        ) : null}
        {renamedFrom ? (
          <div className="px-4 pt-3">
            <Alert status="warning">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>Se generará otro formulario</Alert.Title>
                <Alert.Description>
                  Se abrió como {renamedFrom.feature}/{renamedFrom.name}. Con otra feature o nombre se crean archivos nuevos y los
                  anteriores se conservan; si ya no se usan, elimínalos desde la galería.
                </Alert.Description>
              </Alert.Content>
            </Alert>
          </div>
        ) : null}
        {plan?.notes.length ? (
          <div className="px-4 pt-3">
            {plan.notes.map(note => (
              <p className="flex items-start gap-2 text-[12.5px] text-muted" key={note}>
                <DevIcon className="mt-0.5 shrink-0" name="info" size={14} />
                {note}
              </p>
            ))}
          </div>
        ) : null}
        <div className="min-h-0 flex-1 overflow-auto bg-content1">{selectedFile ? <FileView file={selectedFile} mode={mode} /> : null}</div>
      </div>
    </div>
  )
}

/** Archivos que cambian, con el diff del que se elija, para revisarlos antes de escribirlos. */
export function PlannedFileList({ files }: { files: PlannedFile[] }) {
  const [selectedPath, setSelectedPath] = useState<string | null>(null)
  const selectedFile = files.find(file => file.path === selectedPath) ?? files.find(file => file.status === 'update') ?? files[0]

  if (files.length === 0) return null

  return (
    <>
      <ul className="flex flex-col gap-1">
        {files.map(file => (
          <li key={file.path}>
            <button
              aria-current={file.path === selectedFile?.path ? 'true' : undefined}
              className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/60 ${
                file.path === selectedFile?.path ? 'bg-default' : 'hover:bg-default/60'
              }`}
              onClick={() => setSelectedPath(file.path)}
              type="button"
            >
              <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-foreground">{file.path}</span>
              <Chip className="shrink-0" color={statusMeta[file.status].color} size="sm" variant="soft">
                {statusMeta[file.status].label}
              </Chip>
            </button>
          </li>
        ))}
      </ul>
      {selectedFile ? (
        <div className="max-h-72 overflow-auto rounded-xl border border-separator bg-content1">
          <FileView file={selectedFile} mode="diff" />
        </div>
      ) : null}
    </>
  )
}
