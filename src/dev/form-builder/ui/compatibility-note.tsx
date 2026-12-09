import { Alert, Button } from '@heroui/react'
import type { CompatibilityStatus, FieldFix, TargetCompatibility } from '../core/form-compatibility'
import { type FieldSpec, isFieldSpec } from '../core/form-spec'
import { builderActions } from '../state/form-builder.store'
import { DevIcon } from './dev-icon'

const compatibilityLabels: Record<CompatibilityStatus, string> = {
  compatible: 'Compatible',
  incompatible: 'Incompatible',
  warning: 'Compatible con avisos',
}

export const compatibilitySuffix = (result: TargetCompatibility | undefined) =>
  result && result.status !== 'compatible' ? ` · ${compatibilityLabels[result.status].toLowerCase()}` : ''

export function applyFieldFixes(fixes: FieldFix[]) {
  const changesByName = new Map(fixes.map(fix => [fix.name, fix.changes]))
  builderActions.edit(spec => ({
    ...spec,
    items: spec.items.map(item =>
      isFieldSpec(item) && changesByName.has(item.name) ? ({ ...item, ...changesByName.get(item.name) } as FieldSpec) : item
    ),
  }))
}

export function CompatibilityNote({
  onApplyFixes,
  result,
}: {
  onApplyFixes?: (fixes: FieldFix[]) => void
  result: TargetCompatibility | null
}) {
  if (!result) return null
  const { fixes } = result

  if (result.status === 'compatible') {
    return (
      <p className="flex items-center gap-1.5 text-[12px] text-success">
        <DevIcon name="apply" size={14} />
        Compatible: recibe todos los campos que exige.
      </p>
    )
  }

  return (
    <Alert status={result.status === 'incompatible' ? 'danger' : 'warning'}>
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{compatibilityLabels[result.status]}</Alert.Title>
        <Alert.Description>
          <ul className="flex flex-col gap-1">
            {result.notes.map(note => (
              <li key={note}>{note}</li>
            ))}
          </ul>
          {onApplyFixes && fixes?.length ? (
            <Button className="mt-2" onPress={() => onApplyFixes(fixes)} size="sm" variant="secondary">
              Ajustar los campos al contrato
            </Button>
          ) : null}
        </Alert.Description>
      </Alert.Content>
    </Alert>
  )
}
