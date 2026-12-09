import { Alert, Button, Chip, Spinner } from '@heroui/react'
import { useState } from 'react'
import type { FormFilePlan } from '../../form-builder/core/file-plan'
import { FileView, statusMeta } from '../../form-builder/ui/code-panel'
import { DevIcon } from '../../form-builder/ui/dev-icon'

type PlanPreviewProps = {
  error: string | null
  isApplying: boolean
  isLoading: boolean
  onApply: () => void
  plan: FormFilePlan | null
  validationMessage: string | null
}

export function PlanPreview({ error, isApplying, isLoading, onApply, plan, validationMessage }: PlanPreviewProps) {
  const [selectedPath, setSelectedPath] = useState<string | null>(null)
  const files = plan?.files.filter(file => file.status !== 'unchanged') ?? []
  const selectedFile = files.find(file => file.path === selectedPath) ?? files[0]

  return (
    <div className="grid h-full min-h-0 grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] xl:grid-cols-[minmax(240px,320px)_minmax(0,1fr)] xl:grid-rows-1">
      <div className="flex min-h-0 flex-col border-b border-separator bg-content1 xl:border-b-0 xl:border-r">
        <div className="flex flex-col gap-3 border-b border-separator p-3 sm:p-4">
          <Button className="w-full" isDisabled={!plan || files.length === 0 || isLoading} isPending={isApplying} onPress={onApply}>
            <DevIcon name="generate" size={16} />
            {files.length === 0 ? 'Sin archivos para generar' : `Generar ${files.length} ${files.length === 1 ? 'archivo' : 'archivos'}`}
          </Button>
          <p className="text-[12px] leading-4 text-muted">
            Se escriben todos o ninguno, con el formato de Biome. Si un archivo cambia en disco después de esta vista, se pide revisarla de
            nuevo.
          </p>
        </div>
        <ul className="flex min-h-0 flex-1 gap-1 overflow-x-auto p-2 xl:flex-col xl:overflow-y-auto">
          {files.map(file => (
            <li className="w-56 shrink-0 xl:w-auto" key={file.path}>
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
          <span className="min-w-0 truncate font-mono text-[12.5px] text-foreground">{selectedFile?.path ?? 'Vista previa'}</span>
          {isLoading ? <Spinner size="sm" /> : null}
        </div>
        {validationMessage || error ? (
          <div className="p-4">
            <Alert status={error ? 'danger' : 'warning'}>
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>{error ? 'No se puede generar' : 'Faltan datos'}</Alert.Title>
                <Alert.Description>{error ?? validationMessage}</Alert.Description>
              </Alert.Content>
            </Alert>
          </div>
        ) : null}
        {plan?.notes.length && !error ? (
          <div className="flex flex-col gap-1 px-4 pt-3">
            {plan.notes.map(note => (
              <p className="flex items-start gap-2 text-[12.5px] text-muted" key={note}>
                <DevIcon className="mt-0.5 shrink-0" name="info" size={14} />
                {note}
              </p>
            ))}
          </div>
        ) : null}
        <div className="min-h-0 flex-1 overflow-auto bg-content1">{selectedFile ? <FileView file={selectedFile} mode="diff" /> : null}</div>
      </div>
    </div>
  )
}
