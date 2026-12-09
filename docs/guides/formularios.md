# Formularios en ADAS 3

Los formularios de la aplicación deben seguir una regla simple: el camino fácil es el correcto.

## Regla base

- Usar `AppForm` para crear formularios.
- Usar los wrappers compartidos de `src/shared/ui/form` (ver [Wrappers disponibles](#wrappers-disponibles)) para renderizar campos, `FormGrid` para ubicarlos y `FormActions` para los botones.
- Escribir los schemas con los validadores de `shared/schemas/core/fields.ts`.
- No importar `useForm`, `useController`, `Controller`, `FormProvider`, `Input`, `TextField`, `TextArea`, `NumberField`, `Checkbox`, `CheckboxGroup`, `Select`, `Autocomplete`, `Switch`, `Radio`, `RadioGroup`, `Slider`, `DateField`, `DatePicker`, `DateRangePicker`, `TimeField`, `InputOTP`, `FieldError` o `Label` directamente en código de features, ni paquetes `@tiptap/*`.

## Motivo

Esto evita:

- duplicar la fuente de verdad del valor entre el formulario y el componente
- mezclar reglas de validación distintas entre equipos
- formularios con boilerplate repetitivo
- componentes que parecen iguales pero se comportan distinto

## Qué sí puede tener estado local

El estado visual sí puede vivir en el componente:

- mostrar u ocultar contraseña
- abrir o cerrar un popover
- expandir un acordeón
- manejar foco visual

El valor del campo no debe vivir fuera de `AppForm`.

## Restricción del framework

`biome.json` configura `lint/style/noRestrictedImports`: el editor marca en tiempo real los imports prohibidos fuera de `src/shared/ui/form`, y `bun run lint` (también en el pre-commit y en CI) falla si alguno llega al código.

## Generador

Para diseñar un formulario completo con sus validaciones y generar su código, usar el [Editor de formularios](./editor-de-formularios.md), disponible en desarrollo. El generador también acepta el spec que produce el editor:

```bash
bun run generate:form -- --spec src/features/dashboard/forms/incident-report.form.json
```

Un scaffold base se crea con:

```bash
bun run generate:form -- --feature dashboard --name incident-report --with-action --with-file
```

Opciones útiles:

- `--with-action`: genera también la action de submit y la conecta al formulario.
- `--with-date`: agrega un `FormDatePicker` al scaffold.
- `--with-file`: agrega un `FormFileField` al scaffold.
- `--dry-run`: preview sin tocar disco.

El formulario generado usa los mismos componentes que se describen abajo (`FormGrid`, `FormErrorAlert`, `FormActions`), así que se ve y se comporta igual que uno escrito a mano.

## Ejemplo recomendado

```tsx
import { AppForm } from '@/shared/ui/form/app-form'
import { FormActions, FormErrorAlert } from '@/shared/ui/form/form-feedback'
import { FormGrid } from '@/shared/ui/form/form-grid'
import { FormTextArea } from '@/shared/ui/form/form-text-area'
import { FormTextField } from '@/shared/ui/form/form-text-field'

<AppForm<CategoryFormInput> defaultValues={categoryFormDefaults} onSuccess={onSubmitted} schema={categoryFormSchema} submitAction={submitAction}>
  {({ state }) => (
    <>
      <FormErrorAlert state={state} title="No se pudo guardar la categoría" />

      <FormGrid>
        <FormGrid.Item md={6}>
          <FormTextField<CategoryFormInput> label="Código" name="code" textFieldProps={{ isRequired: true }} />
        </FormGrid.Item>
        <FormGrid.Item md={6}>
          <FormTextField<CategoryFormInput> label="Nombre" name="name" textFieldProps={{ isRequired: true }} />
        </FormGrid.Item>
        <FormGrid.Item>
          <FormTextArea<CategoryFormInput> label="Descripción" name="description" />
        </FormGrid.Item>
      </FormGrid>

      <FormActions onCancel={onCancel} submitLabel={record ? 'Guardar cambios' : 'Crear categoría'} />
    </>
  )}
</AppForm>
```

Los formularios de [administración](./administracion.md) se generan con el [Editor de formularios](./editor-de-formularios.md#formularios-que-completa-la-pantalla) y usan estas mismas piezas.

## Distribución de los campos

`AppForm` ya apila el contenido con el espaciado común; no hace falta envolverlo en un `div`.

`FormGrid` reparte los campos en 12 columnas según el ancho del formulario (no de la pantalla), así el mismo formulario se adapta en una página, un panel o un modal:

| Prop de `FormGrid.Item` | Desde | Por defecto |
| --- | --- | --- |
| `base` | 0 px (móvil, modales estrechos) | 12 (todo el ancho) |
| `md` | 576 px (tablet, paneles) | el de `base` |
| `lg` | 896 px (escritorio) | el de `md` |

- `<FormGrid.Item>` sin props ocupa todo el ancho.
- `md={6}` pone dos campos por fila desde 576 px; `md={4}`, tres.
- `FormGrid.Section` agrega un título de sección a todo el ancho.

Los wrappers ocupan todo el ancho de su celda: no pasar `fullWidth`.

Marcar los campos obligatorios con `isRequired` (en `textFieldProps`, `selectProps`, etc.) para mostrar el asterisco. La validación la hace el schema.

Al cambiar un campo, `AppForm` revalida también los campos ya editados y los que muestran un error. Así, una regla entre dos campos (un `.refine` con `path`) actualiza el error de ambos.

Un campo que la pantalla oculta con la prop `fields` de `AppForm` (`{ campo: { isHidden: true } }`) no se valida ni se envía, así que su schema debe admitirlo ausente (`.optional()`). El editor de formularios lo resuelve en los campos [controlados por la pantalla](./editor-de-formularios.md#formularios-que-completa-la-pantalla).

## Errores y confirmación

- `FormErrorAlert` muestra sobre los campos el error que devuelve la server action.
- La server action valida la entrada con el mismo schema que el formulario. Si la entrada no cumple el schema, responde «Datos inválidos» con errores por campo, que aparecen junto a sus campos correspondientes.
- Los errores de NBase, como un código duplicado o una regla de negocio, llegan solo con su mensaje y se muestran en `FormErrorAlert`.
- El éxito se informa con un toast: envolver la action con `withSuccessToast` (`src/shared/ui/toast/app-toast.ts`), o llamar a `appToast.fromActionResult(result)` en `onSuccess` cuando además hay que limpiar el formulario.
- `FormActions` muestra "Cancelar" (si recibe `onCancel`) y el botón de envío, alineados a la derecha. Con `requireChanges`, el envío se habilita cuando cambia algún valor.

## Formularios en un modal

```tsx
function CategoryFormModalBody({ close, props }: FeatureModalRenderProps<CategoryFormModalProps>) {
  return (
    <CategoryForm
      onCancel={close}
      onSubmitted={close}
      record={props.record}
      submitAction={withSuccessToast(values => saveCategoryAction({ ...values, id: props.record?.id }))}
    />
  )
}

const categoryFormModal = defineFeatureModal<CategoryFormModalProps>({
  key: 'catalog.categoryForm',
  title: props => (props.record ? 'Editar categoría' : 'Nueva categoría'),
  body: CategoryFormModalBody,
  footer: null,
  options: { ...formModalOptions, size: 'md' },
})
```

`formModalOptions` hace que el modal se desplace por dentro y que un clic fuera no descarte lo escrito. `footer: null` deja los botones dentro del formulario. El ancho del modal decide las columnas: `FormGrid` se adapta al ancho del formulario, así que desde `lg` (40rem) los campos de media fila van en dos columnas, desde `3xl` (64rem) se usa el ancho amplio de cada campo y con `md` o menos, una sola columna. Los modales del CRUD generado usan `lg`.

## Validadores comunes

`shared/schemas/core/fields.ts` reúne las reglas que se repiten, con los mensajes de `shared/messages/common.ts`:

| Validador | Uso |
| --- | --- |
| `requiredText(max)` | Texto obligatorio, sin espacios al inicio ni al final. |
| `optionalText(max)` | Texto opcional (`''` cuando está vacío). |
| `emailField` | Correo obligatorio, guardado en minúsculas. |
| `passwordField` | Contraseña nueva con las reglas del backend: 8 caracteres, mayúscula, minúscula, número y símbolo. |
| `optionalPasswordField` | Igual que `passwordField`, pero admite dejarla vacía. |

```ts
export const categoryFormSchema = z.object({
  name: requiredText(100),
  description: optionalText(255),
})
```

Las reglas propias de un formulario (un código con formato fijo, una relación entre campos) se escriben en su schema.

## Botón de envío

`FormSubmitButton` concentra las reglas del envío para que ningún formulario las repita:

- Se desactiva mientras el formulario no es válido según su schema.
- Durante el envío muestra un indicador de carga y conserva el foco; en ese estado Enter no vuelve a enviar.
- Con `requireChanges` permanece desactivado hasta que cambie algún valor, útil en formularios de edición.
- Acepta las demás props de `Button` de HeroUI (`fullWidth`, `size`, `variant`, `isDisabled` para condiciones propias).

Debe renderizarse dentro de `AppForm`. Además, `AppForm` descarta cualquier envío que llegue mientras otro sigue en curso, aunque se dispare sin el botón.

## Wrappers disponibles

- `FormTextField`: para entradas de texto, email, URL o teléfono.
- `FormPasswordField`: para contraseñas, con botón para mostrar u ocultar el valor. Usar `autoComplete="new-password"` al definir una contraseña nueva.
- `FormTextArea`: para texto multilínea.
- `FormRichTextEditor`: para texto con formato (títulos, negritas, listas, citas, código y enlaces) basado en Tiptap. El valor es Markdown, se valida como cualquier cadena y se muestra con el componente [`Markdown`](./markdown-y-search.md). Las tablas, imágenes y listas de tareas del Markdown se muestran y se conservan al editar; el HTML incrustado se convierte a Markdown al editar. Tiptap se carga solo en las pantallas que usan el campo.
- `FormNumberField`: para números con `minValue`, `maxValue` y `step`. El valor del formulario es `number | null`: un campo vacío se guarda como `null`.
- `FormCheckbox`: para booleanos simples.
- `FormSelect`: para selección simple con opciones planas. Con `dependsOn`, solo ofrece las opciones cuyo `parent` coincide con el valor de otro campo (ver [Condiciones y opciones dependientes](./editor-de-formularios.md#condiciones-y-opciones-dependientes)).
- `FormParameterField`: para selección simple o múltiple basada en un grupo de paramétricas. Carga las opciones activas con una action protegida que requiere sesión; `group` identifica el grupo y el valor del campo es el código. `kind` acepta `select`, `autocomplete`, `multiselect`, `radio` o `checkboxGroup`. Los formularios generados desde el editor lo configuran automáticamente. Para uso directo:

  ```tsx
  <FormParameterField<RegistrationFormInput>
    group="DOCUMENT_TYPE"
    isRequired
    kind="select"
    label="Tipo de documento"
    name="documentType"
  />
  ```

  En los formularios generados, el schema valida el formato del código, la obligatoriedad y la cantidad seleccionada; la action de recepción debe validar que el código pertenezca al catálogo y cumpla las reglas del backend. Los valores guardados que ya no estén activos se conservan como no disponibles: en los grupos de casillas pueden desmarcarse y, al quitarlos, desaparecen de las opciones y ya no se pueden volver a elegir; los demás tipos los mantienen deshabilitados.
- `SelectField`: select controlado fuera de un formulario, por ejemplo para los filtros de una tabla. No usa React Hook Form: recibe `value` y `onChange`.
- `FormAutocomplete`: para listas largas con buscador. Con `selectionMode="multiple"` el valor es `string[]`; si no, `string | null`. Con `showChips`, una selección múltiple muestra las opciones elegidas como chips debajo del campo, cada una con un botón para quitarla, y el campo indica cuántas hay. Admite `dependsOn` como `FormSelect`, y con `search` busca las opciones en el servidor mientras se escribe: `search.load({ text, parent })` devuelve las coincidencias y `search.selected`, las opciones ya elegidas.
- `FormSwitch`: para booleanos con affordance de toggle.
- `FormRadioGroup`: para selección única entre varias opciones. Como `FormSelect`, su valor es `string | null` y admite `dependsOn`.
- `FormCheckboxGroup`: para selección múltiple con todas las opciones visibles; el valor es `string[]`. Admite `dependsOn` como `FormSelect`; al cambiar el padre, conserva las opciones marcadas que le pertenecen.
- `FormSlider`: para un número dentro de un rango, con `sliderProps` (`minValue`, `maxValue`, `step`). Siempre tiene valor.
- `FormDatePicker`: para fechas usando la composición base de HeroUI.
- `FormDateRangePicker`: para rangos de fechas; el valor es `{ start, end }` o `null`.
- `FormTimeField`: para horas; el valor es un `Time` o `null`.
- `FormInputOTP`: para códigos de verificación de longitud fija (`length`), solo con números o con letras y números (`charset`).
- `FormFileField`: para archivos simples o múltiples usando `react-dropzone` por debajo, sin perder el control de RHF.
- `FormWhen`: muestra (`effect="show"`, por defecto) o habilita (`effect="enable"`, con `children` como función de `isEnabled`) un campo solo mientras se cumple `when(values)`. Fuera de la condición el campo vuelve a `resetValue` y pierde su error.

Todos los wrappers aceptan `description` para el texto de ayuda bajo el campo.

Fechas, rangos y horas se validan con `dateValueSchema`, `dateRangeValueSchema` y `timeValueSchema` de `shared/schemas/core/date.schema.ts`. Esos schemas aceptan tanto los objetos de `@internationalized/date` del cliente como los objetos planos que llegan al servidor tras la serialización JSON.

## Escape hatches seguros

Los wrappers permiten extensiones controladas sin ceder la propiedad del valor al componente de feature:

- `normalize`: transforma el valor antes de persistirlo en el form.
- `normalizeOn`: define si la normalización ocurre en `change` o en `blur`.
- `onValueChange`: reacciona a cambios del valor sin exponer `onChange` o `onInput` crudos.

Ejemplos de uso válidos:

- convertir a mayúsculas o minúsculas
- quitar espacios extra
- sincronizar otro campo con `setValue`
- disparar lógica derivada de UI

Restricciones de uso:

- `useState` paralelo para el valor del campo
- `onChange`, `onInput`, `value`, `defaultValue` o equivalentes en features
- intentar controlar manualmente primitivas base de HeroUI fuera de `src/shared/ui/form`

## Alcance actual

La política bloquea los componentes base principales que pueden romper el patrón del framework.

Los componentes de HeroUI sin wrapper, como `ComboBox` o `ColorPicker`, se incorporan con el mismo enfoque cuando existe un caso concreto.

## Archivos

`FormFileField` proporciona la capa de carga de archivos y evita que las features dependan directamente de `react-dropzone`.

Ejemplo:

```tsx
import { FormFileField } from '@/shared/ui/form/form-file-field'
import {
  DEFAULT_FILE_ACCEPT,
  DEFAULT_FILE_MAX_COUNT,
  DEFAULT_FILE_MAX_SIZE_BYTES,
} from '@shared/schemas/core/file.schema'

<FormFileField<MyForm>
  accept={DEFAULT_FILE_ACCEPT}
  description="Adjunta la evidencia del incidente"
  label="Archivo"
  maxFiles={DEFAULT_FILE_MAX_COUNT}
  maxSize={DEFAULT_FILE_MAX_SIZE_BYTES}
  multiple
  name="attachments"
/>
```

Reglas:

- el valor pertenece al formulario
- la feature no debe importar `react-dropzone`
- la lógica adicional se implementa mediante `onValueChange`
- el campo muestra los tipos de `accept`, el tamaño de `maxSize` y, con `multiple`, el límite de `maxFiles`; un archivo que no los cumple no se agrega y el motivo aparece como error del campo
- el schema de la action debe validar con `defaultFilesSchema` o con `createFileSchema(...)`
- la validación comprueba tamaño, nombre, MIME permitido y firma binaria de PDF, PNG o JPEG

`existingFiles` recibe metadatos `readonly FileAttachment[]` para mostrar archivos ya guardados debajo del dropzone con `FileAttachmentList`. Puede incluir callbacks como `onDownload` y `onRemove`; estos archivos existentes no forman parte del valor de React Hook Form ni se vuelven a enviar al guardar. El valor del formulario contiene solo los archivos seleccionados en la sesión actual.

La validación visual del campo no sustituye la del servidor. NBase comprueba tamaño y tipo, ejecuta ClamAV y, para archivos detectados como PDF, QPDF antes de persistirlos.

La serialización de acciones usa JSON con base64. Este formato incrementa el tamaño transferido aproximadamente un tercio y está orientado a archivos pequeños o medianos. El límite global se configura con `HONO_MAX_BODY_SIZE`; las cargas pesadas requieren un endpoint multipart dedicado.
