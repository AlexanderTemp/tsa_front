import { Alert, Button, Modal, Spinner } from '@heroui/react'
import { type ReactNode, useEffect, useState } from 'react'
import { appToast } from '@/shared/ui/toast/app-toast'
import { PlannedFileList } from '../../form-builder/ui/code-panel'
import { DevIcon } from '../../form-builder/ui/dev-icon'
import { CheckboxSetting, SelectSetting } from '../../form-builder/ui/inspector-controls'
import type { CrudTableKey, CrudTableSyncChoices, CrudTableSyncPlan } from '../core/flow-graph'
import { flowMapApi } from './flow-map-api'

const messageOf = (reason: unknown) => (reason instanceof Error ? reason.message : String(reason))
const deletedOption = '__eliminado'

function SyncSection({ children, title }: { children: ReactNode; title: string }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-[12.5px] font-medium text-foreground">{title}</h3>
      {children}
    </section>
  )
}

type SyncTableDialogProps = { onApplied: () => void; onClose: () => void; table: CrudTableKey; title: string }

/** Actualiza la fila, el orden y las columnas de una tabla de CRUD con el contrato guardado, con vista previa de los archivos. */
export function SyncTableDialog({ onApplied, onClose, table, title }: SyncTableDialogProps) {
  const [choices, setChoices] = useState<CrudTableSyncChoices | undefined>(undefined)
  const [result, setResult] = useState<CrudTableSyncPlan | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isApplying, setIsApplying] = useState(false)

  useEffect(() => {
    let isCurrent = true
    setIsLoading(true)
    flowMapApi
      .planTableSync(table, choices)
      .then(next => {
        if (!isCurrent) return
        setResult(next)
        setError(null)
      })
      .catch((reason: unknown) => isCurrent && setError(messageOf(reason)))
      .finally(() => isCurrent && setIsLoading(false))
    return () => {
      isCurrent = false
    }
  }, [table, choices])

  const current = result?.choices ?? { columns: [], renames: {} }
  const files = result?.plan.files.filter(file => file.status !== 'unchanged') ?? []
  const sync = result?.sync
  const renameTargets = new Set(Object.values(current.renames))
  const newFields = sync?.added.filter(field => !renameTargets.has(field.name)) ?? []

  const rename = (from: string, to: string | null) => {
    const { [from]: _, ...others } = current.renames
    setChoices({ ...current, renames: to && to !== deletedOption ? { ...others, [from]: to } : others })
  }
  const toggleColumn = (name: string, isSelected: boolean) =>
    setChoices({
      ...current,
      columns: isSelected ? [...current.columns, name] : current.columns.filter(column => column !== name),
    })

  const apply = async () => {
    if (!result) return
    setIsApplying(true)

    try {
      const expectedHashes = Object.fromEntries(result.plan.files.map(file => [file.path, file.beforeHash]))
      const { written } = await flowMapApi.applyTableSync(table, result.choices, expectedHashes)
      appToast.success(`Se escribieron ${written.length} archivos.`)
      onApplied()
    } catch (reason) {
      setError(messageOf(reason))
    } finally {
      setIsApplying(false)
    }
  }

  return (
    <Modal.Backdrop isOpen onOpenChange={isOpen => (isOpen ? null : onClose())}>
      <Modal.Container placement="center" scroll="inside" size="lg">
        <Modal.Dialog aria-label={`Actualizar ${title} desde el contrato`}>
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>Actualizar «{title}» desde el contrato</Modal.Heading>
            <p className="text-[13px] leading-5 text-muted">
              Se ajustan la fila del listado, el orden del servicio y las columnas de la tabla al contrato guardado. El resto del código no
              cambia.
            </p>
          </Modal.Header>
          <Modal.Body className="flex flex-col gap-5">
            {error ? (
              <Alert status="danger">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Title>No se pudo preparar la actualización</Alert.Title>
                  <Alert.Description>{error}</Alert.Description>
                </Alert.Content>
              </Alert>
            ) : null}

            {!result && isLoading ? (
              <div className="flex items-center gap-2 py-6 text-[13px] text-muted">
                <Spinner size="sm" />
                Comparando la tabla con el contrato…
              </div>
            ) : null}

            {sync?.removed.length ? (
              <SyncSection title="Campos que ya no están en la respuesta">
                {sync.removed.map(field => (
                  <SelectSetting
                    description={field.suggested ? `${field.suggested} es nuevo y del mismo tipo.` : undefined}
                    key={field.name}
                    label={field.name}
                    onChange={value => rename(field.name, value)}
                    options={[
                      { id: deletedOption, label: 'Se eliminó: quitar su columna' },
                      ...sync.added
                        .filter(added => added.name === current.renames[field.name] || !renameTargets.has(added.name))
                        .map(added => ({ id: added.name, label: `Ahora se llama ${added.name}` })),
                    ]}
                    value={current.renames[field.name] ?? deletedOption}
                  />
                ))}
              </SyncSection>
            ) : null}

            {newFields.length > 0 ? (
              <SyncSection title="Campos nuevos en la respuesta">
                <p className="text-[12.5px] leading-5 text-muted">La fila los incluye; elegir los que se muestran como columna.</p>
                {newFields.map(field => (
                  <CheckboxSetting
                    description={field.column ? undefined : 'Su tipo no se puede mostrar como columna.'}
                    isDisabled={!field.column}
                    isSelected={current.columns.includes(field.name)}
                    key={field.name}
                    label={field.name}
                    onChange={isSelected => toggleColumn(field.name, isSelected)}
                  />
                ))}
              </SyncSection>
            ) : null}

            {sync && (sync.sorting.added.length > 0 || sync.sorting.removed.length > 0) ? (
              <SyncSection title="Orden">
                <ul className="flex list-disc flex-col gap-1 pl-4 text-[12.5px] leading-5 text-muted">
                  {sync.sorting.added.length > 0 ? <li>Se pueden ordenar: {sync.sorting.added.join(', ')}.</li> : null}
                  {sync.sorting.removed.length > 0 ? <li>Dejan de ordenarse: {sync.sorting.removed.join(', ')}.</li> : null}
                </ul>
              </SyncSection>
            ) : null}

            {result ? (
              <SyncSection title={files.length === 0 ? 'La tabla ya coincide con el contrato guardado.' : 'Archivos que cambian'}>
                {files.length === 0 ? (
                  <p className="text-[12.5px] leading-5 text-muted">
                    Si el backend cambió, adoptar primero el contrato con <code className="font-mono">bun run generate:nbase-api</code>.
                  </p>
                ) : null}
                {result.plan.notes.map(note => (
                  <p className="flex items-start gap-2 text-[12.5px] text-muted" key={note}>
                    <DevIcon className="mt-0.5 shrink-0" name="info" size={14} />
                    {note}
                  </p>
                ))}
                <PlannedFileList files={files} />
              </SyncSection>
            ) : null}
          </Modal.Body>
          <Modal.Footer>
            <Button onPress={onClose} variant="secondary">
              Cancelar
            </Button>
            <Button isDisabled={isLoading || files.length === 0} isPending={isApplying} onPress={() => void apply()}>
              <DevIcon name="apply" size={16} />
              Aplicar
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  )
}
