import { Alert, Button, Modal, Spinner } from '@heroui/react'
import { useEffect, useState } from 'react'
import { appToast } from '@/shared/ui/toast/app-toast'
import type { FormBuilderProject, FormFilePlan } from '../../form-builder/core/file-plan'
import type { FormSpec } from '../../form-builder/core/form-spec'
import { ActionSettings } from '../../form-builder/ui/action-settings'
import { PlannedFileList } from '../../form-builder/ui/code-panel'
import { DevIcon } from '../../form-builder/ui/dev-icon'
import { formBuilderApi } from '../../form-builder/ui/form-builder-api'
import { useSpecIssues } from '../../form-builder/ui/spec-issues'
import { selectedTargetCompatibility, useFormCompatibility } from '../../form-builder/ui/use-form-compatibility'

type ActionChanges = Partial<FormSpec['action']>

const messageOf = (reason: unknown) => (reason instanceof Error ? reason.message : String(reason))

type ConnectionEditorProps = {
  hasOwnAction: boolean
  initialSpec: FormSpec
  onApplied: () => void
  onClose: () => void
  project: FormBuilderProject
}

function ConnectionEditor({ hasOwnAction, initialSpec, onApplied, onClose, project }: ConnectionEditorProps) {
  const [spec, setSpec] = useState(initialSpec)
  const [plan, setPlan] = useState<FormFilePlan | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isApplying, setIsApplying] = useState(false)
  const issues = useSpecIssues(spec)
  const hasIssues = issues.messages.length > 0
  const compatibility = useFormCompatibility(spec)
  const isIncompatible = selectedTargetCompatibility(spec, compatibility)?.status === 'incompatible'

  useEffect(() => {
    setPlan(null)
    if (hasIssues) return

    let isCurrent = true
    const timer = window.setTimeout(() => {
      formBuilderApi
        .plan(spec)
        .then(nextPlan => {
          if (!isCurrent) return
          setPlan(nextPlan)
          setError(null)
        })
        .catch((reason: unknown) => isCurrent && setError(messageOf(reason)))
    }, 300)

    return () => {
      isCurrent = false
      window.clearTimeout(timer)
    }
  }, [spec, hasIssues])

  const files = plan?.files.filter(file => file.status !== 'unchanged') ?? []

  const apply = async () => {
    if (!plan) return
    setIsApplying(true)

    try {
      const expectedHashes = Object.fromEntries(plan.files.map(file => [file.path, file.beforeHash]))
      const result = await formBuilderApi.apply(spec, expectedHashes)
      appToast.success(`Se escribieron ${result.written.length} archivos.`)
      onApplied()
    } catch (reason) {
      setError(messageOf(reason))
    } finally {
      setIsApplying(false)
    }
  }

  return (
    <>
      <Modal.Body className="flex flex-col gap-4">
        {hasOwnAction ? null : (
          <Alert status="warning">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>Quien usa el formulario le pasa la action</Alert.Title>
              <Alert.Description>
                «{initialSpec.title}» no tiene action propia: la pantalla o el modal que lo usa le pasa submitAction, que tiene prioridad.
                La action que se conecte aquí solo se usa donde no se pase esa prop.
              </Alert.Description>
            </Alert.Content>
          </Alert>
        )}
        <div className="flex flex-col gap-3">
          <ActionSettings
            compatibility={compatibility}
            issue={issues.issueFor}
            onChange={(changes: ActionChanges) => setSpec(current => ({ ...current, action: { ...current.action, ...changes } }))}
            project={project}
            spec={spec}
          />
        </div>

        {error ? (
          <Alert status="danger">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>No se pudo preparar la conexión</Alert.Title>
              <Alert.Description>{error}</Alert.Description>
            </Alert.Content>
          </Alert>
        ) : null}

        {!hasIssues && !plan && !error ? (
          <div className="flex items-center gap-2 text-[13px] text-muted">
            <Spinner size="sm" />
            Preparando los cambios…
          </div>
        ) : null}

        {plan ? (
          <section className="flex flex-col gap-2">
            <h3 className="text-[12.5px] font-medium text-foreground">
              {files.length === 0 ? 'El formulario ya está conectado así.' : 'Archivos que cambian'}
            </h3>
            {plan.notes.map(note => (
              <p className="flex items-start gap-2 text-[12.5px] text-muted" key={note}>
                <DevIcon className="mt-0.5 shrink-0" name="info" size={14} />
                {note}
              </p>
            ))}
            <PlannedFileList files={files} />
          </section>
        ) : null}
      </Modal.Body>
      <Modal.Footer>
        <Button onPress={onClose} variant="secondary">
          Cancelar
        </Button>
        <Button isDisabled={!plan || files.length === 0 || isIncompatible} isPending={isApplying} onPress={() => void apply()}>
          <DevIcon name="apply" size={16} />
          Conectar
        </Button>
      </Modal.Footer>
    </>
  )
}

type ConnectFormDialogProps = {
  changes: ActionChanges
  form: { feature: string; name: string }
  onApplied: () => void
  onClose: () => void
  project: FormBuilderProject
  title: string
}

/** Cambia la action de un formulario del editor y muestra los archivos que se escriben antes de confirmar. */
export function ConnectFormDialog({ changes, form, onApplied, onClose, project, title }: ConnectFormDialogProps) {
  const [loaded, setLoaded] = useState<{ hasOwnAction: boolean; spec: FormSpec } | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isCurrent = true
    formBuilderApi
      .loadSpec(form.feature, form.name)
      .then(
        ({ spec: saved }) =>
          isCurrent && setLoaded({ hasOwnAction: saved.action.enabled, spec: { ...saved, action: { ...saved.action, ...changes } } })
      )
      .catch((reason: unknown) => isCurrent && setError(messageOf(reason)))
    return () => {
      isCurrent = false
    }
  }, [form.feature, form.name, changes])

  return (
    <Modal.Backdrop isOpen onOpenChange={isOpen => (isOpen ? null : onClose())}>
      <Modal.Container placement="center" scroll="inside" size="lg">
        <Modal.Dialog aria-label={`Server action de ${title}`}>
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>Server action de «{title}»</Modal.Heading>
            <p className="text-[13px] leading-5 text-muted">
              Se regenera el formulario con el editor: el componente llama a la action elegida y, si es nueva, se crean su contrato, la
              server action y el helper.
            </p>
          </Modal.Header>
          {loaded ? (
            <ConnectionEditor
              hasOwnAction={loaded.hasOwnAction}
              initialSpec={loaded.spec}
              onApplied={onApplied}
              onClose={onClose}
              project={project}
            />
          ) : (
            <Modal.Body>
              {error ? (
                <Alert status="danger">
                  <Alert.Indicator />
                  <Alert.Content>
                    <Alert.Title>No se pudo abrir el formulario</Alert.Title>
                    <Alert.Description>{error}</Alert.Description>
                  </Alert.Content>
                </Alert>
              ) : (
                <div className="flex items-center gap-2 py-6 text-[13px] text-muted">
                  <Spinner size="sm" />
                  Leyendo el formulario…
                </div>
              )}
            </Modal.Body>
          )}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  )
}
