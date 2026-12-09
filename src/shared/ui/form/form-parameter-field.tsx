import { Button } from '@heroui/react'
import { parameterGroupSchema } from '@shared/schemas/core/parameter-options.schema'
import type { ReactNode } from 'react'
import { type FieldPath, type FieldValues, useWatch } from 'react-hook-form'
import { requiresSession, useParameterOptions } from '@/shared/hooks/use-parameter-options'
import { FormAutocomplete } from './form-autocomplete'
import { FormCheckboxGroup } from './form-checkbox-group'
import { FormRadioGroup } from './form-radio-group'
import { FormSelect } from './form-select'

type FormParameterFieldProps<TValues extends FieldValues> = {
  kind: 'select' | 'autocomplete' | 'multiselect' | 'radio' | 'checkboxGroup'
  group: string
  name: FieldPath<TValues>
  label: ReactNode
  description?: ReactNode
  placeholder?: string
  showChips?: boolean
  isRequired?: boolean
  isDisabled?: boolean
}

/** Opciones activas de un grupo, compartidas entre campos mediante la caché de SWR. El valor enviado es el código. */
export function FormParameterField<TValues extends FieldValues>({
  description,
  group,
  isDisabled = false,
  isRequired = false,
  kind,
  label,
  name,
  placeholder,
  showChips,
}: FormParameterFieldProps<TValues>) {
  const parsedGroup = parameterGroupSchema.safeParse(group)
  const { data, error, isLoading, mutate } = useParameterOptions(group)
  const selected = useWatch<TValues>({ name })
  const values: string[] = Array.isArray(selected)
    ? selected.filter((value: unknown): value is string => typeof value === 'string')
    : typeof selected === 'string' && selected
      ? [selected]
      : []
  const options = (data ?? []).map(option => ({
    description: option.description ?? undefined,
    id: option.code,
    label: option.name,
    value: option.code,
    disabled: false,
  }))

  // Al editar, conservar los códigos retirados del catálogo; nunca borrar un dato guardado durante la carga.
  for (const value of new Set(values)) {
    if (!options.some(option => option.value === value)) {
      options.push({
        description: undefined,
        disabled: kind !== 'checkboxGroup',
        id: value,
        label: data ? `${value} (no disponible)` : value,
        value,
      })
    }
  }

  const disabled = isDisabled || !parsedGroup.success || isLoading || Boolean(error)
  const common = { description, label, name, options }
  const state = { isDisabled: disabled, isRequired }

  return (
    <div className="flex flex-col gap-2">
      {kind === 'select' ? (
        <FormSelect<TValues>
          {...common}
          emptyOption={isRequired ? undefined : (placeholder ?? 'Sin seleccionar')}
          selectProps={{ ...state, placeholder: placeholder ?? (isRequired ? 'Selecciona una opción' : 'Sin seleccionar') }}
        />
      ) : kind === 'radio' ? (
        <FormRadioGroup<TValues> {...common} groupProps={state} />
      ) : kind === 'checkboxGroup' ? (
        <FormCheckboxGroup<TValues> {...common} groupProps={state} />
      ) : (
        <FormAutocomplete<TValues>
          {...common}
          autocompleteProps={{ ...state, placeholder }}
          selectionMode={kind === 'multiselect' ? 'multiple' : 'single'}
          showChips={showChips}
        />
      )}
      {!parsedGroup.success ? (
        <p className="text-sm text-muted" role="status">
          Indica un grupo de paramétricas válido.
        </p>
      ) : error ? (
        <div className="flex items-center gap-2 text-sm text-danger" role="alert">
          <span>
            {requiresSession(error)
              ? `Inicia sesión para cargar las opciones de ${parsedGroup.data}.`
              : `No se pudieron cargar las opciones de ${parsedGroup.data}.`}
          </span>
          <Button onPress={() => void mutate()} size="sm" variant="tertiary">
            Reintentar
          </Button>
        </div>
      ) : isLoading ? (
        <p className="text-sm text-muted" role="status">
          Cargando opciones…
        </p>
      ) : data?.length === 0 ? (
        <p className="text-sm text-muted" role="status">
          El grupo {parsedGroup.data} no tiene opciones activas.
        </p>
      ) : null}
    </div>
  )
}

export type { FormParameterFieldProps }
