import { z } from 'zod'
import {
  getAllTags,
  maxTagLength,
  maxTagsPerItem,
  normalizeTag,
  preferencesActions,
  usePreferencesSelector,
} from '@/shared/stores/preferences.store'
import { AppForm } from '@/shared/ui/form/app-form'
import { FormCheckboxGroup } from '@/shared/ui/form/form-checkbox-group'
import { FormActions } from '@/shared/ui/form/form-feedback'
import { FormTextField } from '@/shared/ui/form/form-text-field'

const splitTags = (value: string) =>
  value
    .split(',')
    .map(tag => tag.trim())
    .filter(Boolean)

const navigationTagsSchema = z
  .object({
    newTags: z.string().max(200),
    selected: z.array(z.string()),
  })
  .refine(values => splitTags(values.newTags).every(tag => normalizeTag(tag) !== null), {
    message: `Cada etiqueta puede tener hasta ${maxTagLength} caracteres.`,
    path: ['newTags'],
  })
  .refine(values => new Set([...values.selected, ...splitTags(values.newTags)].map(tag => tag.toLowerCase())).size <= maxTagsPerItem, {
    message: `Una opción admite hasta ${maxTagsPerItem} etiquetas.`,
    path: ['newTags'],
  })

type NavigationTagsInput = z.infer<typeof navigationTagsSchema>

type SettingsNavigationTagsFormProps = {
  onCancel?: () => void
  onSubmitted?: () => void
  /** Ruta de la opción del menú cuyas etiquetas se editan. */
  path: string
}

export function SettingsNavigationTagsForm({ onCancel, onSubmitted, path }: SettingsNavigationTagsFormProps) {
  const tags = usePreferencesSelector(snapshot => snapshot.preferences.tags)
  const currentTags = tags[path] ?? []
  const availableTags = getAllTags(tags)

  return (
    <AppForm<NavigationTagsInput>
      defaultValues={{ newTags: '', selected: currentTags }}
      onSuccess={() => onSubmitted?.()}
      schema={navigationTagsSchema}
      submitAction={async values => {
        preferencesActions.setTags(path, [...values.selected, ...splitTags(values.newTags)])
        return { status: 'success', message: 'Etiquetas guardadas' }
      }}
    >
      {() => (
        <>
          {availableTags.length > 0 ? (
            <FormCheckboxGroup<NavigationTagsInput>
              label="Tus etiquetas"
              name="selected"
              options={availableTags.map(tag => ({ label: tag, value: tag }))}
            />
          ) : null}
          <FormTextField<NavigationTagsInput>
            description={`Separadas por coma. Hasta ${maxTagsPerItem} por opción.`}
            inputProps={{ placeholder: 'Ejemplo: Diario, Cierre de mes' }}
            label={availableTags.length > 0 ? 'Nuevas etiquetas' : 'Etiquetas'}
            name="newTags"
          />
          <FormActions onCancel={onCancel} submitLabel="Guardar" />
        </>
      )}
    </AppForm>
  )
}
