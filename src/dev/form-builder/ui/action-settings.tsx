import { Button } from '@heroui/react'
import { suggestEndpointActionName } from '../../feature-builder/core/defaults'
import { AccessSetting } from '../../feature-builder/ui/settings'
import { type FormBuilderProject, isFormEndpoint } from '../core/file-plan'
import type { FormCompatibility } from '../core/form-compatibility'
import { type FormSpec, getFields } from '../core/form-spec'
import { getFormNames, toKebabCase } from '../core/naming'
import { addContractFields } from './builder-canvas'
import { applyFieldFixes, CompatibilityNote, compatibilitySuffix } from './compatibility-note'
import { SegmentedSetting, SelectSetting, SwitchSetting, TextSetting } from './inspector-controls'
import { useContractFields } from './use-contract-fields'
import { selectedTargetCompatibility } from './use-form-compatibility'

type ActionChanges = Partial<FormSpec['action']>

/** Cambios para enviar el formulario a un endpoint con una action nueva, con un nombre que no choca con las existentes. */
export function endpointActionChanges(endpoint: string, project: Pick<FormBuilderProject, 'actions'> | null): ActionChanges {
  const takenActionKeys = (project?.actions ?? []).map(action => action.name.split('.')[1] ?? action.name)
  return { access: 'protected', enabled: true, endpoint, name: suggestEndpointActionName(endpoint, takenActionKeys), source: 'endpoint' }
}

type ActionSettingsProps = {
  compatibility: FormCompatibility | null
  issue: (property: string) => string | undefined
  onChange: (changes: ActionChanges, property: string) => void
  project: FormBuilderProject | null
  spec: FormSpec
}

/** La server action del formulario: de ejemplo, nueva para un endpoint del contrato o una existente de su feature. */
export function ActionSettings({ compatibility, issue, onChange, project, spec }: ActionSettingsProps) {
  const names = getFormNames(spec)
  const featureActions = (project?.actions ?? []).filter(action => action.feature === spec.feature)
  const bodyEndpoints = (project?.endpoints ?? []).filter(isFormEndpoint)
  const selectedEndpoint = bodyEndpoints.find(endpoint => endpoint.key === spec.action.endpoint)
  const endpointSummary = (selectedEndpoint?.summary || selectedEndpoint?.dto || '').replace(/\.$/, '')
  const existingAction = featureActions.find(action => action.name === spec.action.existing)
  const existingDescription = !existingAction
    ? `Actions de ${spec.feature} que reciben datos.`
    : existingAction.inputSchema === names.schemaName
      ? 'Valida con el schema de este formulario: recibe los valores tal cual.'
      : `Valida con ${existingAction.inputSchema}: el formulario le envía ${names.payloadFunctionName}(values).`
  const selected = selectedTargetCompatibility(spec, compatibility)
  const endpointFields = useContractFields(spec.action.enabled && spec.action.source === 'endpoint' ? spec.action.endpoint : null).result
  const formFieldNames = new Set(getFields(spec).map(field => field.name))
  const missingFields = endpointFields?.fields.filter(field => !formFieldNames.has(field.name)) ?? []

  return (
    <>
      <SwitchSetting
        description="Sin action, la pantalla que usa el formulario pasa submitAction."
        isSelected={spec.action.enabled}
        label="Enviar a una server action"
        onChange={enabled => onChange({ enabled }, 'enabled')}
      />
      {spec.action.enabled ? (
        <>
          <SegmentedSetting
            label="Action"
            onChange={source => onChange(source === 'endpoint' ? { access: 'protected', source } : { source }, 'source')}
            options={[
              { id: 'example', label: 'De ejemplo' },
              { id: 'endpoint', label: 'Endpoint' },
              { id: 'existing', label: 'Existente' },
            ]}
            value={spec.action.source}
          />
          {spec.action.source === 'existing' ? (
            <>
              <SelectSetting
                isSearchable
                description={existingDescription}
                error={issue('action.existing')}
                label="Action existente"
                onChange={existing => onChange({ existing: existing ?? undefined }, 'existing')}
                options={featureActions.map(action => ({
                  id: action.name,
                  label: `${action.name}${compatibilitySuffix(compatibility?.actions[action.name])}`,
                }))}
                placeholder={featureActions.length > 0 ? 'Selecciona' : `La feature ${spec.feature} no tiene actions con entrada`}
                value={spec.action.existing}
              />
              <CompatibilityNote onApplyFixes={applyFieldFixes} result={selected} />
            </>
          ) : (
            <>
              {spec.action.source === 'endpoint' ? (
                <SelectSetting
                  isSearchable
                  description={
                    selectedEndpoint
                      ? `${endpointSummary ? `${endpointSummary}. ` : ''}La action valida con el schema del formulario y envía ${names.payloadFunctionName}(values) al endpoint.`
                      : 'Endpoints con cuerpo JSON y sin parámetros en la ruta.'
                  }
                  error={issue('action.endpoint')}
                  label="Endpoint del backend"
                  onChange={endpoint => endpoint && onChange(endpointActionChanges(endpoint, project), 'endpoint')}
                  options={bodyEndpoints.map(endpoint => ({
                    id: endpoint.key,
                    label: `${endpoint.key}${compatibilitySuffix(compatibility?.endpoints[endpoint.key])}`,
                  }))}
                  value={spec.action.endpoint}
                />
              ) : null}
              {spec.action.source === 'endpoint' && missingFields.length > 0 ? (
                <Button className="self-start" onPress={() => addContractFields(missingFields)} size="sm" variant="secondary">
                  Agregar {missingFields.length === 1 ? '1 campo' : `${missingFields.length} campos`} del endpoint
                </Button>
              ) : null}
              <CompatibilityNote onApplyFixes={applyFieldFixes} result={selected} />
              <TextSetting
                description={
                  spec.action.source === 'example'
                    ? 'Genera el contrato, una server action que devuelve los valores y el helper de cliente.'
                    : 'Si la action ya existe, se conserva.'
                }
                error={issue('action.name')}
                isMonospace
                label="Nombre de la action"
                onChange={name => onChange({ name: toKebabCase(name) }, 'name')}
                value={spec.action.name}
              />
              {spec.action.source === 'example' ? (
                <SegmentedSetting
                  label="Acceso"
                  onChange={access => onChange(access === 'public' ? { access, permissions: [], roles: [] } : { access }, 'access')}
                  options={[
                    { id: 'protected', label: 'Protegida' },
                    { id: 'public', label: 'Pública' },
                  ]}
                  value={spec.action.access}
                />
              ) : null}
              {spec.action.access === 'protected' ? (
                <AccessSetting
                  description="Sin permisos ni roles, cualquier sesión válida puede enviar el formulario."
                  onChange={changes => onChange(changes, 'access-rule')}
                  value={spec.action}
                />
              ) : null}
            </>
          )}
        </>
      ) : null}
    </>
  )
}
