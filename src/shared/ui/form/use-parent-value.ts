import { useEffect, useRef } from 'react'
import { type FieldPath, type FieldValues, get, useFormContext, useWatch } from 'react-hook-form'

function toParentKey(value: unknown) {
  return value === null || value === undefined || value === '' ? null : String(value)
}

/**
 * Valor del campo padre de un campo dependiente (`dependsOn`), o `null` mientras está vacío. `onParentChange`
 * se llama cuando el padre cambia, no al montar: así un registro que se edita conserva su valor.
 */
export function useParentValue<TValues extends FieldValues>(
  dependsOn: FieldPath<TValues> | undefined,
  onParentChange: (parentKey: string | null) => void
) {
  const { control } = useFormContext<TValues>()
  const parentKey = useWatch({ compute: values => (dependsOn ? toParentKey(get(values, dependsOn)) : null), control })
  const previousKey = useRef(parentKey)
  const onParentChangeRef = useRef(onParentChange)
  onParentChangeRef.current = onParentChange

  useEffect(() => {
    if (previousKey.current === parentKey) return
    previousKey.current = parentKey
    onParentChangeRef.current(parentKey)
  }, [parentKey])

  return parentKey
}
