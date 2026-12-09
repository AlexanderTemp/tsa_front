import { Alert, Button, Modal, Spinner } from '@heroui/react'
import { useEffect, useState } from 'react'
import { appToast } from '@/shared/ui/toast/app-toast'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'
import { emitUsageSnippet } from '../form-builder/core/emit-component'
import type { FormDeletionPlan, FormSummary } from '../form-builder/core/file-plan'
import { type FormSpec, getFields, isFieldSpec } from '../form-builder/core/form-spec'
import { resolveSpan } from '../form-builder/core/layout'
import { PlannedFileList } from '../form-builder/ui/code-panel'
import { DevIcon } from '../form-builder/ui/dev-icon'
import { formBuilderApi } from '../form-builder/ui/form-builder-api'
import { UsageLine, UsageSnippet } from '../usage-snippet'

const relativeTime = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })
const timeUnits: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 31_536_000],
  ['month', 2_592_000],
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
]

function formatUpdatedAt(isoDate: string) {
  const seconds = (new Date(isoDate).getTime() - Date.now()) / 1000
  const unit = timeUnits.find(([, size]) => Math.abs(seconds) >= size)
  return unit ? relativeTime.format(Math.round(seconds / unit[1]), unit[0]) : 'hace un momento'
}

function FormThumbnail({ spec }: { spec: FormSpec }) {
  return (
    <div aria-hidden className="relative h-32 overflow-hidden rounded-xl border border-separator bg-background px-4 pt-3.5">
      <div className="grid grid-cols-12 gap-x-2 gap-y-2">
        {spec.items.slice(0, 16).map(item => {
          if (!isFieldSpec(item)) {
            return <span className="col-span-12 mt-1 h-1.5 w-2/5 rounded-full bg-foreground/25" key={item.id} />
          }

          const span = resolveSpan(item.span, 'lg')
          const isInline = item.kind === 'checkbox' || item.kind === 'switch'

          return (
            <span className="flex flex-col gap-1" key={item.id} style={{ gridColumn: `span ${span} / span ${span}` }}>
              {isInline ? (
                <span className="flex items-center gap-1">
                  <span className="size-2.5 shrink-0 rounded-sm border border-foreground/25" />
                  <span className="h-0.75 w-1/2 rounded-full bg-foreground/20" />
                </span>
              ) : (
                <>
                  <span className="h-0.75 w-2/5 rounded-full bg-foreground/20" />
                  <span className={`rounded-sm border border-foreground/15 bg-content1 ${item.kind === 'textarea' ? 'h-6' : 'h-3'}`} />
                </>
              )}
            </span>
          )
        })}
      </div>
      <span className="absolute inset-x-0 bottom-0 h-10 bg-linear-to-t from-background to-transparent" />
    </div>
  )
}

type FormCardProps = {
  onClone: () => void
  onDelete: () => void
  onEdit: () => void
  summary: FormSummary & { spec: FormSpec }
}

export function FormCard({ onClone, onDelete, onEdit, summary }: FormCardProps) {
  const { spec } = summary
  const fieldCount = getFields(spec).length
  const actionLabel = !spec.action.enabled
    ? 'Sin server action'
    : spec.action.source === 'existing'
      ? `Usa ${spec.action.existing}`
      : spec.action.source === 'endpoint'
        ? `Envía a ${spec.action.endpoint}`
        : spec.action.access === 'protected'
          ? 'Action protegida'
          : 'Action pública'

  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-separator bg-content1 shadow-[0_1px_2px_0_rgb(0_0_0/0.04)]">
      <button
        aria-label={`Editar ${spec.title}`}
        className="block rounded-t-2xl p-2.5 pb-0 text-left outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
        onClick={onEdit}
        type="button"
      >
        <FormThumbnail spec={spec} />
      </button>

      <div className="flex flex-1 flex-col gap-3 p-4 pt-3.5">
        <div className="min-w-0">
          <h3 className="truncate text-[15px] font-semibold text-foreground">{spec.title}</h3>
          <p className="truncate font-mono text-[12px] text-muted">
            {summary.feature}/{summary.name}
          </p>
        </div>

        <p className="text-[12.5px] text-muted">
          {fieldCount} {fieldCount === 1 ? 'campo' : 'campos'} · {actionLabel} · {formatUpdatedAt(summary.updatedAt)}
        </p>
        <UsageLine usages={summary.usages} />
        <UsageSnippet usage={emitUsageSnippet(spec)} />

        <div className="mt-auto flex items-center gap-1.5 pt-1">
          <Button onPress={onEdit} size="sm" variant="secondary">
            <DevIcon name="edit" size={15} />
            Editar
          </Button>
          <Button onPress={onClone} size="sm" variant="ghost">
            <DevIcon name="clone" size={15} />
            Clonar
          </Button>
          <AppTooltip content="Eliminar" placement="top">
            <Button
              aria-label={`Eliminar ${spec.title}`}
              className="ml-auto text-muted hover:text-danger"
              isIconOnly
              onPress={onDelete}
              size="sm"
              variant="ghost"
            >
              <DevIcon name="remove" size={16} />
            </Button>
          </AppTooltip>
        </div>
      </div>
    </article>
  )
}

export function InvalidFormCard({ summary }: { summary: FormSummary }) {
  return (
    <article className="flex min-w-0 flex-col gap-2 rounded-2xl border border-danger/40 bg-content1 p-4">
      <p className="flex items-center gap-2 text-[14px] font-semibold text-foreground">
        <DevIcon className="text-danger" name="danger" size={16} />
        {summary.name}
      </p>
      <p className="truncate font-mono text-[12px] text-muted">
        src/features/{summary.feature}/forms/{summary.name}.form.json
      </p>
      <p className="text-[12.5px] leading-5 text-danger">{summary.error}</p>
      <p className="text-[12.5px] text-muted">Corrige el archivo a mano para abrirlo en el editor.</p>
    </article>
  )
}

export function DeleteFormDialog({ onClose, onDeleted, summary }: { onClose: () => void; onDeleted: () => void; summary: FormSummary }) {
  const [plan, setPlan] = useState<FormDeletionPlan | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const title = summary.spec?.title ?? summary.name

  useEffect(() => {
    formBuilderApi
      .planDeletion(summary.feature, summary.name)
      .then(setPlan)
      .catch((planError: unknown) => setError(planError instanceof Error ? planError.message : String(planError)))
  }, [summary.feature, summary.name])

  const files = plan?.files.filter(file => file.status !== 'unchanged') ?? []
  const isBlocked = !plan || plan.usages.length > 0

  const confirm = async () => {
    if (!plan) return
    setIsDeleting(true)

    try {
      const expectedHashes = Object.fromEntries(plan.files.map(file => [file.path, file.beforeHash]))
      const result = await formBuilderApi.deleteForm(summary.feature, summary.name, expectedHashes)
      appToast.success(`Se eliminó «${title}» (${result.changed.length} archivos).`)
      onDeleted()
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : String(deleteError))
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Modal.Backdrop isOpen onOpenChange={isOpen => (isOpen ? null : onClose())}>
      <Modal.Container placement="center" scroll="inside" size="lg">
        <Modal.Dialog aria-label={`Eliminar ${title}`}>
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>Eliminar «{title}»</Modal.Heading>
            <p className="text-[13px] leading-5 text-muted">
              Se borran el spec, el schema y el componente generados. Si la server action se generó para este formulario, también se quitan
              su contrato, la action y el helper.
            </p>
          </Modal.Header>
          <Modal.Body className="flex flex-col gap-3">
            {error ? (
              <Alert status="danger">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Title>No se puede eliminar</Alert.Title>
                  <Alert.Description>{error}</Alert.Description>
                </Alert.Content>
              </Alert>
            ) : null}

            {!plan && !error ? (
              <div className="flex items-center gap-2 py-6 text-[13px] text-muted">
                <Spinner size="sm" />
                Revisando los archivos del formulario…
              </div>
            ) : null}

            {plan && plan.usages.length > 0 ? (
              <Alert status="warning">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Title>El formulario está en uso</Alert.Title>
                  <Alert.Description>
                    Quita sus referencias antes de eliminarlo:
                    <ul className="mt-1 flex flex-col gap-0.5 font-mono text-[12px]">
                      {plan.usages.map(usage => (
                        <li key={usage}>{usage}</li>
                      ))}
                    </ul>
                  </Alert.Description>
                </Alert.Content>
              </Alert>
            ) : null}

            {plan?.notes.map(note => (
              <p className="flex items-start gap-2 text-[12.5px] text-muted" key={note}>
                <DevIcon className="mt-0.5 shrink-0" name="info" size={14} />
                {note}
              </p>
            ))}

            <PlannedFileList files={files} />
          </Modal.Body>
          <Modal.Footer>
            <Button onPress={onClose} variant="secondary">
              Cancelar
            </Button>
            <Button isDisabled={isBlocked} isPending={isDeleting} onPress={() => void confirm()} variant="danger">
              Eliminar formulario
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  )
}
