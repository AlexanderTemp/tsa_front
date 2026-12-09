import { Alert, Button, Card } from '@heroui/react'
import { useMemo, useState } from 'react'
import { AppForm } from '@/shared/ui/form/app-form'
import { FormSubmitButton } from '@/shared/ui/form/form-submit-button'
import { getFields, isFieldSpec } from '../core/form-spec'
import { fullWidthClassName, getSpanClassName, layoutTierMeta } from '../core/layout'
import { buildDefaultValues, buildRuntimeSchema } from '../core/runtime-schema'
import { useBuilderSelector } from '../state/form-builder.store'
import { PreviewCondition, PreviewItem } from './field-renderer'
import { getTierForWidth, TierBar, useElementWidth } from './tier-bar'

function serializePreviewValue(_key: string, value: unknown) {
  if (value instanceof File) return `File(${value.name}, ${value.size} B)`
  // Fechas y horas de @internationalized/date se muestran en ISO, como las vería quien las lea en la action.
  if (value && typeof value === 'object' && ('calendar' in value || 'hour' in value)) return String(value)
  return value
}

export function PreviewPanel() {
  const spec = useBuilderSelector(context => context.spec)
  const fields = getFields(spec)
  const tier = useBuilderSelector(context => context.tier)
  const [formContainer, setFormContainer] = useState<HTMLDivElement | null>(null)
  const containerWidth = useElementWidth(formContainer)
  const actualTier = containerWidth > 0 ? getTierForWidth(containerWidth) : tier
  const schema = useMemo(() => buildRuntimeSchema(spec), [spec])
  const defaultValues = useMemo(() => buildDefaultValues(spec), [spec])
  const [submitted, setSubmitted] = useState<string | null>(null)
  // Remonta el formulario cuando cambia la estructura para que los valores por defecto se apliquen.
  const formKey = useMemo(() => JSON.stringify(spec.items), [spec.items])

  const note =
    actualTier === tier
      ? `${layoutTierMeta[tier].description} Ancho del formulario: ${Math.round(containerWidth)} px.`
      : `No hay espacio para el tamaño ${layoutTierMeta[tier].label.toLowerCase()}; se ve ${layoutTierMeta[actualTier].label.toLowerCase()} (${Math.round(containerWidth)} px).`

  return (
    <>
      <TierBar note={note} />
      <div className="mx-auto flex w-full flex-col gap-4" style={{ maxWidth: layoutTierMeta[tier].previewWidth }}>
        <Card>
          <Card.Header>
            <Card.Title>{spec.title}</Card.Title>
            {spec.description ? <Card.Description>{spec.description}</Card.Description> : null}
          </Card.Header>
          <Card.Content>
            <div ref={setFormContainer}>
              <AppForm<Record<string, unknown>>
                defaultValues={defaultValues}
                key={formKey}
                schema={schema}
                submitAction={values => {
                  setSubmitted(JSON.stringify(values, serializePreviewValue, 2))
                  return { message: 'Validación correcta. En la vista previa no se llama a la server action.', status: 'success' }
                }}
              >
                {({ form, state }) => (
                  <div className="@container flex flex-col gap-5">
                    {state ? (
                      <Alert status={state.status === 'success' ? 'success' : 'danger'}>
                        <Alert.Indicator />
                        <Alert.Content>
                          <Alert.Description>{state.message}</Alert.Description>
                        </Alert.Content>
                      </Alert>
                    ) : null}
                    <div className="grid grid-cols-12 gap-x-4 gap-y-5">
                      {spec.items.map(item => (
                        <PreviewCondition fields={fields} item={item} key={item.id}>
                          {isEnabled => (
                            <div className={isFieldSpec(item) ? getSpanClassName(item.span) : fullWidthClassName}>
                              <PreviewItem isEnabled={isEnabled} item={item} />
                            </div>
                          )}
                        </PreviewCondition>
                      ))}
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        onPress={() => {
                          form.reset(defaultValues)
                          setSubmitted(null)
                        }}
                        variant="secondary"
                      >
                        Restablecer
                      </Button>
                      <FormSubmitButton>{spec.submitLabel}</FormSubmitButton>
                    </div>
                  </div>
                )}
              </AppForm>
            </div>
          </Card.Content>
        </Card>

        {submitted ? (
          <Card>
            <Card.Header>
              <Card.Title>Valores validados</Card.Title>
              <Card.Description>Lo que recibiría la server action tras pasar el schema.</Card.Description>
            </Card.Header>
            <Card.Content>
              <pre className="overflow-x-auto rounded-(--radius) bg-default p-3 font-mono text-[12px] leading-5">{submitted}</pre>
            </Card.Content>
          </Card>
        ) : null}
      </div>
    </>
  )
}
