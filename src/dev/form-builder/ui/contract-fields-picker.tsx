import { Button, ComboBox, Input, Label, ListBox, Spinner } from '@heroui/react'
import { useState } from 'react'
import { getCatalogEntry } from '../core/field-catalog'
import { type FormBuilderProject, isFormEndpoint } from '../core/file-plan'
import type { FormSpec } from '../core/form-spec'
import { useBuilderSelector } from '../state/form-builder.store'
import { endpointActionChanges } from './action-settings'
import { addContractFields } from './builder-canvas'
import { CheckboxSetting } from './inspector-controls'
import { useContractFields } from './use-contract-fields'

type ContractFieldsPickerProps = {
  onAdded?: () => void
  project: FormBuilderProject
}

function describeDestination(action: FormSpec['action']) {
  if (!action.enabled) return 'la pantalla que lo usa pasa submitAction'
  if (action.source === 'example') return 'la action de ejemplo'
  if (action.source === 'endpoint') return action.endpoint ?? 'un endpoint sin elegir'
  return action.existing ? `la action ${action.existing}` : 'una action existente sin elegir'
}

export function ContractFieldsPicker({ onAdded, project }: ContractFieldsPickerProps) {
  const [endpoint, setEndpoint] = useState<string | null>(null)
  const [sendChoice, setSendChoice] = useState<boolean | null>(null)
  const { error, isLoading, result } = useContractFields(endpoint)
  const action = useBuilderSelector(context => context.spec.action)
  const endpoints = project.endpoints
  const selected = endpoints.find(item => item.key === endpoint)
  const canBeDestination = selected !== undefined && isFormEndpoint(selected)
  const isDestination = action.enabled && action.source === 'endpoint' && action.endpoint === endpoint
  const sendToEndpoint = canBeDestination && !isDestination && (sendChoice ?? (action.enabled && action.source === 'example'))

  const selectEndpoint = (key: string | null) => {
    setEndpoint(key)
    setSendChoice(null)
  }

  const addFields = () => {
    if (!result || !endpoint) return
    addContractFields(result.fields, spec =>
      sendToEndpoint ? { ...spec, action: { ...spec.action, ...endpointActionChanges(endpoint, project) } } : spec
    )
    selectEndpoint(null)
    onAdded?.()
  }

  return (
    <section className="flex flex-col gap-2.5 rounded-xl border border-separator bg-content1 p-3">
      <div>
        <h2 className="text-[12.5px] font-semibold text-foreground">Desde el contrato</h2>
        <p className="text-[11.5px] leading-4 text-muted">
          Agrega los campos del cuerpo de un endpoint del backend, con sus tipos y validaciones.
        </p>
      </div>

      <ComboBox
        aria-label="Endpoint del backend"
        fullWidth
        onSelectionChange={key => selectEndpoint(key === null ? null : String(key))}
        selectedKey={endpoint}
      >
        <Label className="sr-only">Endpoint del backend</Label>
        <ComboBox.InputGroup>
          <Input placeholder="Buscar endpoint" />
          <ComboBox.Trigger />
        </ComboBox.InputGroup>
        <ComboBox.Popover>
          <ListBox>
            {endpoints.map(item => (
              <ListBox.Item id={item.key} key={item.key} textValue={`${item.key} ${item.summary} ${item.dto ?? ''}`}>
                <span className="flex min-w-0 flex-col">
                  <span className="font-mono text-[12px]">{item.key}</span>
                  <span className="truncate text-[11px] text-muted">{item.summary || item.dto}</span>
                </span>
              </ListBox.Item>
            ))}
          </ListBox>
        </ComboBox.Popover>
      </ComboBox>

      {isLoading ? (
        <span className="inline-flex items-center gap-2 text-[12px] text-muted">
          <Spinner color="current" size="sm" />
          Leyendo el contrato…
        </span>
      ) : null}
      {error ? <p className="text-[12px] text-danger">{error}</p> : null}

      {result ? (
        <div className="flex flex-col gap-2.5">
          {result.fields.length > 0 ? (
            <ul className="flex flex-col gap-1 text-[12px]">
              {result.fields.map(field => (
                <li className="flex items-baseline justify-between gap-2" key={field.name}>
                  <span className="min-w-0 truncate text-foreground">
                    {field.label}
                    {field.required ? <span className="text-danger"> *</span> : null}
                  </span>
                  <span className="shrink-0 text-[11px] text-muted">{getCatalogEntry(field.kind).label}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[12px] text-muted">El cuerpo no tiene campos que el editor pueda representar.</p>
          )}

          {result.skipped.length > 0 ? (
            <div className="flex flex-col gap-1 rounded-lg bg-warning/10 p-2 text-[11.5px]">
              <span className="font-medium text-foreground">No se agregan</span>
              {result.skipped.map(field => (
                <span className="text-muted" key={field.name}>
                  <span className="font-mono text-foreground">{field.name}</span>
                  {field.required ? ' (requerido)' : ''}: {field.reason}
                </span>
              ))}
            </div>
          ) : null}

          {result.fields.length > 0 ? (
            <CheckboxSetting
              description={
                !canBeDestination
                  ? 'Tiene parámetros en la ruta: la pantalla que usa el formulario pasa submitAction, como en el CRUD.'
                  : isDestination
                    ? 'Ya es el destino del formulario.'
                    : `Destino actual: ${describeDestination(action)}.`
              }
              isDisabled={!canBeDestination || isDestination}
              isSelected={isDestination || sendToEndpoint}
              label="Enviar el formulario a este endpoint"
              onChange={setSendChoice}
            />
          ) : null}

          <Button isDisabled={result.fields.length === 0} onPress={addFields} size="sm">
            Agregar {result.fields.length === 1 ? '1 campo' : `${result.fields.length} campos`}
          </Button>
        </div>
      ) : null}
    </section>
  )
}
