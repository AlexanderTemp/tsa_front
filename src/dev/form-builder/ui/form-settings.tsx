import { defaultErrorTitle } from '../core/emit-component'
import type { FormBuilderProject } from '../core/file-plan'
import type { FormSpec } from '../core/form-spec'
import { getFormNames, toKebabCase } from '../core/naming'
import { builderActions, useBuilderSelector } from '../state/form-builder.store'
import { ActionSettings } from './action-settings'
import { applyFieldFixes, CompatibilityNote } from './compatibility-note'
import { SelectSetting, SettingsGroup, TextAreaSetting, TextSetting } from './inspector-controls'
import { useFormCompatibility } from './use-form-compatibility'

type IssueLookup = (property: string) => string | undefined

function editForm(changes: Partial<FormSpec>, property: string) {
  builderActions.edit(spec => ({ ...spec, ...changes }), { coalesceKey: `form:${property}` })
}

function editAction(changes: Partial<FormSpec['action']>, property: string) {
  builderActions.edit(spec => ({ ...spec, action: { ...spec.action, ...changes } }), { coalesceKey: `action:${property}` })
}

export function FormSettings({ issue, project }: { issue: IssueLookup; project: FormBuilderProject | null }) {
  const spec = useBuilderSelector(context => context.spec)
  const names = getFormNames(spec)
  const compatibility = useFormCompatibility(spec)

  return (
    <>
      <SettingsGroup title="Formulario">
        <SelectSetting
          isSearchable
          error={issue('feature')}
          label="Feature"
          onChange={feature => feature && editForm({ feature }, 'feature')}
          options={(project?.features ?? [spec.feature]).map(feature => ({ id: feature, label: feature }))}
          value={spec.feature}
        />
        <TextSetting
          description="kebab-case. Define los nombres de archivos, schema y componente."
          error={issue('name')}
          isMonospace
          label="Nombre"
          onChange={value => {
            const name = toKebabCase(value)
            const action = spec.action.name === `submit-${spec.name}` ? { ...spec.action, name: `submit-${name}` } : spec.action
            editForm({ action, name }, 'name')
          }}
          value={spec.name}
        />
        <TextSetting error={issue('title')} label="Título" onChange={title => editForm({ title }, 'title')} value={spec.title} />
        <TextAreaSetting
          label="Descripción"
          onChange={description => editForm({ description: description || undefined }, 'description')}
          value={spec.description ?? ''}
        />
        <TextSetting
          error={issue('submitLabel')}
          label="Texto del botón"
          onChange={submitLabel => editForm({ submitLabel }, 'submitLabel')}
          value={spec.submitLabel}
        />
        <TextSetting
          description="Encabeza el mensaje del servidor cuando el envío falla."
          error={issue('errorTitle')}
          label="Título del error"
          onChange={errorTitle => editForm({ errorTitle: errorTitle || undefined }, 'errorTitle')}
          placeholder={defaultErrorTitle}
          value={spec.errorTitle ?? ''}
        />
      </SettingsGroup>

      <SettingsGroup title="Server action">
        <ActionSettings compatibility={compatibility} issue={issue} onChange={editAction} project={project} spec={spec} />
      </SettingsGroup>

      {compatibility?.crud.length ? (
        <SettingsGroup title="CRUD">
          {compatibility.crud.map(({ path, result }) => (
            <div className="flex flex-col gap-2" key={path}>
              <p className="text-[12px] text-muted">
                Lo usa el CRUD de <code className="font-mono">{path}</code>: sus campos se comparan con el contrato del recurso.
              </p>
              <CompatibilityNote onApplyFixes={applyFieldFixes} result={result} />
            </div>
          ))}
        </SettingsGroup>
      ) : null}

      <SettingsGroup title="Archivos">
        <ul className="flex flex-col gap-1.5 font-mono text-[11.5px] leading-4 text-muted wrap-anywhere">
          <li>{names.paths.spec}</li>
          <li>{names.paths.schema}</li>
          <li>{names.paths.component}</li>
          {spec.action.enabled && spec.action.source !== 'existing' ? (
            <>
              {spec.action.source === 'endpoint' ? <li>{`shared/schemas/${spec.feature}/${spec.action.name}.schema.ts`}</li> : null}
              <li>{names.paths.contracts}</li>
              <li>{names.paths.serverActions}</li>
              <li>{names.paths.clientActions}</li>
            </>
          ) : null}
        </ul>
        <p className="text-[12px] text-muted">
          El componente se exporta como <code className="font-mono">{names.componentName}</code>.
        </p>
      </SettingsGroup>
    </>
  )
}
