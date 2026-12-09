import { type ReactNode, useEffect } from 'react'
import { type FieldPath, type FieldPathValue, type FieldValues, useFormContext, useWatch } from 'react-hook-form'

type FormWhenProps<TValues extends FieldValues, TName extends FieldPath<TValues>> = {
  /** Campo que depende de la condición. */
  name: TName
  /** Valor al que vuelve el campo mientras la condición no se cumple. */
  resetValue: FieldPathValue<TValues, TName>
  when: (values: TValues) => boolean
} & ({ effect?: 'show'; children: ReactNode } | { effect: 'enable'; children: (isEnabled: boolean) => ReactNode })

/**
 * Muestra (`effect="show"`) o habilita (`effect="enable"`) un campo solo mientras se cumple `when`. Fuera de la
 * condición el campo vuelve a `resetValue` y pierde su error, para no enviar ni validar un valor que no se ve.
 */
export function FormWhen<TValues extends FieldValues, TName extends FieldPath<TValues> = FieldPath<TValues>>(
  props: FormWhenProps<TValues, TName>
) {
  const { clearErrors, control, setValue } = useFormContext<TValues>()
  const { name, resetValue, when } = props
  const isMet = useWatch({ compute: when, control })

  useEffect(() => {
    if (isMet) return
    setValue(name, resetValue)
    clearErrors(name)
  }, [clearErrors, isMet, name, resetValue, setValue])

  if (props.effect === 'enable') return props.children(isMet)
  return isMet ? props.children : null
}

export type { FormWhenProps }
