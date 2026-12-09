# Editor de formularios

El editor de formularios permite diseñar un formulario arrastrando componentes a una rejilla de 12 columnas, definir sus validaciones y generar el código del framework: schema Zod, componente con `AppForm` y, opcionalmente, contrato, server action y helper de cliente.

El editor existe solo en desarrollo. Ni su interfaz ni el código de generación forman parte del build de producción.

## Uso

1. Ejecutar `bun run dev`.
2. Abrir la pestaña **Formularios** del [Catálogo de componentes](./catalogo-de-componentes.md) (`/__dev/componentes?tipo=formularios`), que lista los formularios del proyecto (ver [Formularios del proyecto](#formularios-del-proyecto)).
3. Crear uno con **Nuevo formulario** o abrir uno existente con **Editar**. `/__dev/formularios`, o "Editor de formularios" en la búsqueda global (`Ctrl K` / `⌘K`), abre el editor directamente con el último borrador o, sin borrador, con un formulario vacío.
4. Agregar componentes desde el catálogo: arrastrándolos al lienzo o con clic o `Enter`, que los inserta después del campo seleccionado. Para partir del backend, elegir un endpoint en **Desde el contrato** (ver [Campos desde el contrato](#campos-desde-el-contrato)).
5. Configurar cada campo en el inspector (pestaña **Campo**), los datos del formulario y de la server action (pestaña **Formulario**) y las validaciones entre campos (pestaña **Reglas**).
6. Probar el formulario en **Vista previa**: usa los wrappers reales y el mismo schema que se generará; el envío valida, pero no llama a la server action.
7. Abrir **Código** (o **Revisar y generar**), revisar el diff de cada archivo y pulsar **Generar**.

Por debajo de 1280 px el catálogo se abre con **Agregar** y por debajo de 1024 px el inspector se abre con **Propiedades** o con el botón de edición de cada campo. En pantallas táctiles, los botones de subir y bajar de cada campo sustituyen al arrastre.

Atajos en el lienzo: `Ctrl Z` / `⌘Z` deshace, `Ctrl ⇧ Z` / `⌘⇧Z` rehace, `Supr` elimina el campo seleccionado y `Esc` vuelve a los ajustes del formulario. El borrador se conserva en el navegador al recargar; mientras tenga cambios sin generar, el catálogo de componentes ofrece continuarlo o descartarlo.

## Formularios del proyecto

La pestaña **Formularios** del catálogo de componentes muestra cada spec de `src/features/*/forms` con una maqueta de su rejilla, la cantidad de campos, el tipo de server action, la fecha de modificación y los archivos que importan su componente. Los formularios escritos a mano (`components/*-form.tsx`) aparecen después, con su código de uso. **Volver a los formularios** regresa del editor a esa pestaña.

| Acción | Resultado |
|---|---|
| **Editar** | Abre el spec en el editor. También se abre con `/__dev/formularios?editar=<feature>/<nombre>`, el enlace que usa el [Mapa de flujo](./mapa-de-flujo.md). |
| Formulario nuevo de una feature | `/__dev/formularios?feature=<feature>` abre el editor con esa feature elegida; el [Mapa de flujo](./mapa-de-flujo.md#agregar-desde-el-mapa) lo usa con `volver` para regresar al mapa al generar. |
| **Clonar** | Abre una copia sin guardar con el nombre `<nombre>-copia` y su propia action `submit-<nombre>-copia`. También con `/__dev/formularios?clonar=<feature>/<nombre>`. |
| **Copiar** (bloques **Imports** y **Uso**) | Copia por separado los `import` y el ejemplo de uso, para pegarlos en la cabecera y en el cuerpo de una página o un modal. |
| Eliminar (papelera) | Muestra los archivos que se borran o modifican, con su diff, y pide confirmación. |

Al eliminar un formulario:

- Se borran el spec, el schema y el componente. Un schema o componente que no lleve el encabezado del editor detiene la eliminación.
- El contrato, la server action y el helper de cliente se quitan solo si el contrato valida con el schema del formulario; una action reutilizada de otro formulario se conserva. Una action creada desde un endpoint se quita con el schema de su respuesta.
- La eliminación no se permite mientras otro archivo de `src`, `shared`, `server` o `tests` use el componente, el schema, sus tipos o la action. El diálogo lista esos archivos.
- Si algún archivo cambia en disco después de abrir el diálogo, la eliminación se cancela y pide revisarla de nuevo.

## Componentes del catálogo

El catálogo presenta los componentes con su nombre en inglés. Cada campo nuevo recibe una etiqueta inicial en español que se conserva en el formulario generado; **Textarea**, por ejemplo, usa «Texto largo».

| Componente | Wrapper generado | Validaciones disponibles |
|---|---|---|
| Text | `FormTextField` | obligatorio, longitud, [formato](#formatos-de-texto), patrón, mayúsculas |
| Textarea | `FormTextArea` | obligatorio, longitud |
| Rich text | `FormRichTextEditor` | obligatorio, longitud del Markdown |
| Password | `FormPasswordField` | obligatorio, longitud, patrón y validación de contraseña segura, o política de contraseñas del backend |
| OTP | `FormInputOTP` | obligatorio, longitud exacta, solo números o letras y números |
| Select | `FormSelect` | obligatorio, valor dentro de las opciones o, con opciones de la pantalla, UUID o texto con longitud máxima |
| Autocomplete | `FormAutocomplete` | obligatorio, valor dentro de las opciones o de la pantalla |
| Multiselect | `FormAutocomplete` (`selectionMode="multiple"`; con **Mostrar las elegidas como chips**, `showChips`) | obligatorio, valores dentro de las opciones o de la pantalla, mínimo y máximo de opciones |
| Radio group | `FormRadioGroup` | obligatorio, valor dentro de las opciones o de la pantalla |
| Checkbox group | `FormCheckboxGroup` | obligatorio, valores dentro de las opciones o de la pantalla, mínimo y máximo de opciones |
| Checkbox | `FormCheckbox` | debe marcarse |
| Switch | `FormSwitch` | — |
| Number | `FormNumberField` | obligatorio, entero, mínimo y máximo |
| Slider | `FormSlider` | mínimo y máximo |
| Date | `FormDatePicker` | obligatorio, fecha mínima y máxima, fija u hoy |
| Date range | `FormDateRangePicker` | obligatorio, inicio no posterior al fin, fecha mínima y máxima, fija u hoy |
| Time | `FormTimeField` | obligatorio, hora mínima y máxima |
| File | `FormFileField` | obligatorio, tipos, cantidad y tamaño máximo |
| Section | encabezado de bloque | — |

Reglas que aplica el editor sin configuración:

- Una lista opcional ofrece su placeholder como opción para volver a dejarla vacía (`emptyOption` de `FormSelect`); sin placeholder, la opción es "Sin seleccionar".
- Un número obligatorio con valor por defecto nunca queda vacío: su tipo es `number`, no `number | null`.
- Un correo se guarda en minúsculas.
- Un formulario con una contraseña nueva (`new-password`) y sin campo de correo incluye un campo de usuario oculto (`autoComplete="username"`), para que el gestor de contraseñas asocie la contraseña a la cuenta.
- Un patrón propio reemplaza la validación del formato elegido, salvo en el correo, que aplica ambas.

El componente generado usa las piezas comunes de [formularios](./formularios.md): `FormErrorAlert` para el error del servidor, con el **Título del error** de la pestaña **Formulario** (`errorTitle` en el spec; sin él, "No se pudo enviar"), `FormGrid` para la distribución y `FormActions` para "Cancelar" y el envío. Con server action propia, el éxito se informa con un toast (`withSuccessToast`). Los campos obligatorios llevan `isRequired`.

### Formatos de texto

El **Formato** de un campo Text define el teclado y el autocompletado del navegador, y una validación que el schema aplica en el cliente y en el BFF. Las validaciones usan [`validator`](https://github.com/validatorjs/validator.js), la misma biblioteca de `class-validator` en NBase, mediante las funciones de `shared/schemas/core/string-formats.ts`.

| Formato | Valida | Ejemplo válido |
|---|---|---|
| Texto libre | — | — |
| Correo electrónico | `isEmail`; se guarda en minúsculas | `persona@agetic.gob.bo` |
| URL | `isURL` con `http` o `https` | `https://agetic.gob.bo` |
| Teléfono | patrón: dígitos, espacios, paréntesis y guiones, con `+` inicial opcional | `+591 2 2180000` |
| Celular de Bolivia | `isMobilePhone` con `es-BO`: 8 dígitos que empiezan con 6 o 7, con `+591` opcional y sin espacios | `71234567` |
| Fecha (DD/MM/AAAA) | `isDate` con el formato `DD/MM/YYYY` estricto | `29/02/2024` |
| Solo números | `isNumeric` sin signos ni decimales | `0123` |
| Letras y números | `isAlphanumeric` con `es-ES`, que admite tildes y ñ, sin espacios | `Ñandú2024` |
| Solo ASCII | `isAscii`: sin tildes, ñ ni emojis | `Hola mundo 123!` |
| Tarjeta de crédito | `isCreditCard`: número de una red conocida con dígito verificador válido; admite espacios y guiones | `4111 1111 1111 1111` |
| UUID | `isUUID` | `8f14e45f-ceea-467f-a9b5-2c5b3a1f0e11` |
| ULID | `isULID` | `01ARZ3NDEKTSV4RRFFQ69G5FAV` |
| Hash SHA-256 | `isHash` con `sha256`: 64 caracteres hexadecimales | `e3b0c442…b855` |
| Data URI | `isDataURI` | `data:image/png;base64,iVBORw0KGgo=` |

Para elegir una fecha en un calendario, usar el componente **Date**; el formato Fecha valida una fecha escrita como texto. Un data URI suele superar los 120 caracteres que el campo admite por defecto: ajustar la **Longitud máxima**. Un número de tarjeta es un dato sensible: el formato solo valida su forma, y guardarlo o enviarlo a un servicio exige las medidas de seguridad que correspondan.

El componente Password ofrece **Contraseña segura** (`isStrongPassword`): al menos 8 caracteres con mayúscula, minúscula, número y símbolo. A diferencia de la **Política de contraseñas del backend**, la ñ y las letras con tilde no cuentan como símbolo; para contraseñas que valida NBase, usar la política del backend.

## Campos desde el contrato

El bloque **Desde el contrato**, al inicio del catálogo, lista los endpoints del contrato de NBase (`server/generated/nbase-openapi.json`) que reciben un cuerpo JSON. Al elegir uno, muestra los campos que el editor puede representar y los agrega con un clic, después del campo seleccionado:

| Propiedad del contrato | Campo |
|---|---|
| Enum | Select, con los valores del enum como opciones |
| `boolean` | Switch |
| `integer` o `number` | Number, con mínimo, máximo y valor por defecto |
| Lista de valores de un enum | Multiselect |
| Lista de `string` con `format: uuid` sin enum | Multiselect con valores UUID y opciones provistas por la pantalla |
| `string` con `format: date` | Date |
| `string` cuyo nombre contiene `password` | Password |
| `string` con `x-parameter-group` | Select con opciones del grupo cargadas durante la ejecución |
| Lista de `string` con `x-parameter-group` en la propiedad o sus elementos | Multiselect con opciones del grupo cargadas durante la ejecución |
| `string` con `format: email`, `uri` o `uuid` | Text con el formato correo, URL o UUID |
| `string` de más de 255 caracteres | Textarea |
| Otro `string` | Text, con longitudes y patrón |

La etiqueta toma el `title` de la propiedad; el texto de ejemplo (`example`), el placeholder; el mensaje del patrón, el `x-pattern-message` que NBase publica con el mensaje de su `@Matches`, sin el nombre de la propiedad al inicio («Revisa el formato.» si no lo publica); y los campos que el cuerpo exige quedan obligatorios. Las propiedades sin un campo adecuado, como una lista de texto sin catálogo ni formato o un objeto anidado, no se agregan: el bloque las indica con el motivo para agregarlas a mano. Los campos llegan como cualquier otro: se ajustan, reordenan o eliminan en el lienzo, y un nombre que ya existe en el formulario recibe un sufijo. Al repetir un campo con opciones por props, ambas selecciones comparten el catálogo y guardan sus valores por separado. **Clave del catálogo** permite elegir la propiedad de `options` que alimenta cada campo.

Cuando el formulario envía a un endpoint o lo usa un CRUD generado, el **Nombre** de cada campo ofrece las propiedades de esos cuerpos que ningún otro campo usa, con su etiqueta y si son obligatorias; también admite cualquier otro nombre. Así, al reemplazar un campo por otro componente, el nombre del contrato queda disponible para el nuevo. Al elegir una propiedad, el campo toma del contrato lo que su componente admite:

- La etiqueta, si conserva la del componente, y la obligatoriedad, salvo en casillas, interruptores y deslizadores.
- Las longitudes, el patrón y el ejemplo como placeholder en los campos de texto; el mínimo y el máximo en los numéricos.
- En los campos de opciones, las del enum o el grupo de paramétricas; una propiedad UUID pasa a **Por props** con valores UUID.
- En enums estáticos, los valores por defecto y las asociaciones con el campo padre se conservan por valor de opción. Los valores por defecto que salen del enum se descartan. Si el campo depende de otro, las opciones nuevas requieren asignar su opción padre antes de generar.
- Al elegir un grupo de paramétricas, se eliminan la dependencia de otro campo y los valores por defecto anteriores, porque el grupo es fijo y sus opciones se cargan durante la ejecución.

`x-parameter-group` identifica un grupo de opciones dinámicas, como `DOCUMENT_TYPE` en `documentType` de usuarios. El selector carga las opciones con la sesión durante la ejecución y muestra un estado vacío si el grupo no tiene opciones activas. Conserva `maxLength` cuando es menor que el máximo de 50 caracteres de los códigos; las listas conservan `minItems` y `maxItems` dentro del rango del editor, hasta 50 selecciones. Los campos paramétricos con un grupo inválido o reglas adicionales no representables (`format`, `pattern` o `minLength` mayor que 1) se indican como omitidos para revisión manual. Los enums tienen prioridad y generan opciones estáticas.

La casilla **Enviar el formulario a este endpoint** deja además el endpoint como destino del envío (**Endpoint** en [Server action](#server-action)). Viene marcada cuando el formulario usa la action de ejemplo y desmarcada cuando ya tiene otro destino, que la casilla indica. Un endpoint con parámetros en la ruta, como `PATCH /instructors/{id}`, solo aporta los campos: la pantalla que usa el formulario pasa `submitAction`, como en el CRUD. Los mismos criterios arman el formulario base de `generate:crud` (`scripts/_shared/nbase-form-fields.ts`).

## Server action

En la pestaña **Formulario**, **Enviar a una server action** conecta el formulario con una action. Sin ella, el componente exige `submitAction` y la pantalla que lo usa decide qué hacer con los valores.

| Action | Qué genera | Qué recibe la action |
|---|---|---|
| **De ejemplo** | Contrato, server action que devuelve los valores y helper de cliente | Los valores del formulario |
| **Endpoint** | Contrato, schema de la respuesta, server action que llama al endpoint y helper de cliente | Los valores del formulario; en el servidor los convierte con `to<X>FormPayload` y arma el cuerpo con `toNbaseBody`, igual que el servicio de un CRUD |
| **Existente** | Nada: el componente importa el helper de la action elegida | Los valores, si la action valida con el schema del formulario; si no, el registro de `to<X>FormPayload(valores)` |

- **Endpoint** ofrece los endpoints con cuerpo JSON y sin parámetros en la ruta, como `POST /parameters`. La action es protegida y conserva los permisos y roles elegidos. Si al formulario le faltan campos del cuerpo del endpoint, **Agregar N campos del endpoint** los agrega con los mismos criterios que **Desde el contrato**. Un formulario de edición, que necesita el `id` de la ruta, se conecta como en el CRUD: la pantalla pasa `submitAction`.
- **Existente** lista las actions con entrada de la feature del formulario, por su helper en `lib/<feature>.actions.ts`; las de carga de tablas no se ofrecen. Si la action valida con otro schema, por ejemplo una creada con `generate:action --endpoint`, el formulario le envía su registro (`to<X>FormPayload(valores)`). Los opcionales vacíos del formulario (`''` o `null`) pueden no coincidir con el contrato; para ese caso conviene **Endpoint**, que omite los vacíos con `toNbaseBody`.
- Debajo del selector se indica si el destino es compatible con los datos del formulario. El editor compara el registro del formulario con la entrada de la action (su schema convertido a JSON Schema) o con el cuerpo del endpoint en el contrato:

  | Estado | Cuándo |
  |---|---|
  | Compatible | Recibe todos los campos que exige, con tipos que coinciden. |
  | Compatible con avisos | Descarta campos del formulario, exige un campo que en el formulario es opcional, espera un entero donde el formulario admite decimales, no acepta alguna de sus opciones, valida un tipo propio, como una fecha de calendario, o tiene reglas más estrictas que el formulario. En el caso del tipo propio, `bun run check:types` confirma si coincide. |
  | Incompatible | Al formulario le falta un campo que el destino exige, un tipo no coincide o el destino rechaza campos que no conoce. |

  Las reglas que se comparan son la longitud, el rango numérico y la cantidad de opciones elegidas; con un endpoint, también el correo, la URL y el patrón del contrato. Una diferencia en estas reglas genera un aviso cuando el formulario acepta más que el destino. En campos paramétricos también se compara la longitud máxima del código (50 caracteres por defecto) con `maxLength` o `items.maxLength` del destino. Los tipos propios reciben un aviso porque no se pueden comparar por completo, y un patrón propio del formulario no se compara. **Ajustar los campos al contrato** copia esas reglas, la obligatoriedad y el entero a los campos del formulario; en campos paramétricos conserva el grupo.

  La lista de actions y endpoints marca los destinos con avisos e incompatibles. La compatibilidad no impide generar desde el editor, por ejemplo para agregar después los campos que faltan. Con el formulario sin campos no se evalúa.
- Si un CRUD usa el formulario, el grupo **CRUD** de la pestaña **Formulario** lo compara con el cuerpo del alta del recurso (o de la edición, si no hay alta) con las mismas reglas, y ofrece el mismo ajuste. `bun run generate:nbase-api` lista los formularios que dejan de coincidir con el contrato nuevo (ver [Contrato con el backend](./contrato-backend.md#adoptar-un-contrato-nuevo)).
- Si la action de ejemplo o la del endpoint ya existe, la regeneración la conserva.
- Cambiar la action no elimina la que el formulario generó antes: la vista **Código** avisa que se conserva, por si otro código la usa.
- La misma conexión se cambia desde el [Mapa de flujo](./mapa-de-flujo.md#conectar-un-formulario).

## Formularios que completa la pantalla

Un formulario de alta y edición recibe de la pantalla o del modal que lo usa lo que el spec no puede fijar: los valores del registro, las opciones que vienen del backend y el estado de algunos campos. Los formularios de [administración](./administracion.md) siguen este patrón.

| Propiedad del campo | Prop del componente | Uso |
|---|---|---|
| **Origen de las opciones: Manuales** | Opciones incluidas en el spec | Se definen y editan en el inspector; el schema limita los valores al catálogo del spec. |
| **Origen de las opciones: Paramétricas** (`parameterOptions.group`) | `FormParameterField` carga el grupo | Se elige el grupo desde una lista buscable que incluye grupos sin opciones activas. Al seleccionarlo, el editor carga sus opciones activas para la vista previa y el valor por defecto; si no tiene opciones activas, el campo indica que está vacío. Requiere una sesión iniciada. El valor enviado es el código y la etiqueta visible es el nombre. |
| **Origen de las opciones: Por props** (`screenOptions`) | `options.<campo>` | Opciones cargadas por la pantalla, por ejemplo roles o datos dependientes de otro campo. El schema valida un UUID o un texto con longitud máxima. Las opciones de ejemplo del spec solo se usan en la vista previa. Con UUID, el editor genera sus valores y el inspector muestra solo las etiquetas. |
| **Controlado por la pantalla** (`screenControl`) | `fields.<campo>` | Ocultar (`isHidden`), deshabilitar (`isDisabled`) o cambiar la ayuda (`description`) del campo, por ejemplo el código que no se cambia al editar. Un campo de archivo no se deshabilita. Un campo oculto no se valida ni se envía: el schema lo admite ausente, las reglas que lo usan no se aplican y `to<Nombre>FormPayload` lo omite. Si el campo es obligatorio, al ocultarlo esa exigencia queda a cargo de la server action o del backend. |
| **Búsqueda en el servidor** (`screenOptions.search`, lista con búsqueda o selección múltiple) | `options.<campo>` | Un objeto `{ load, selected }`: `load({ text, parent })` devuelve las opciones que coinciden con el texto escrito, y `selected` las ya elegidas, como las del registro que se edita, para mostrar su etiqueta. |

```tsx
<AdminRoleForm
  defaultValues={record ? toRoleFormValues(withoutNulls(record)) : undefined}
  fields={record ? { code: { description: 'El código no se puede cambiar.', isDisabled: true } } : {}}
  onCancel={close}
  onSubmitted={close}
  options={{ permissions: permissions.map(permission => ({ label: permission.description, value: permission.code })) }}
  submitAction={withSuccessToast(values => saveRoleAction({ ...values, id: record?.id }))}
  submitLabel={record ? 'Guardar cambios' : undefined}
/>
```

Sin **Enviar a una server action**, el componente exige `submitAction` y la action la elige quien lo usa; en el ejemplo, el modal agrega el `id` del registro al editar. Una action conectada después en el spec solo se usa donde no se pase `submitAction`.

En **Propiedades**, el selector **Componente** permite cambiar un campo entre Select, Autocomplete, Multiselect, Radio group y Checkbox group. Los cinco tipos admiten los mismos orígenes de opciones, **Depende de**, hasta 200 opciones manuales y un valor por defecto opcional. El selector informa los efectos del cambio:

- Al pasar de selección múltiple a simple, conserva el primer valor.
- La búsqueda en el servidor solo está disponible para Autocomplete y Multiselect.
- Al pasar de selección simple a múltiple, se deben revisar los campos dependientes y las condiciones o reglas que comparan su valor.

El editor muestra los avisos antes de aplicar el cambio y permite deshacerlo.

Los campos de selección simple y múltiple, grupos de radio y grupos de casillas admiten los tres orígenes. Las opciones paramétricas se obtienen mediante una action protegida que requiere sesión y consulta solo opciones activas del grupo en su orden. SWR comparte las consultas del mismo grupo; al volver a cargar o revalidar, el formulario recibe las opciones nuevas sin regenerar el código. Si falla la consulta, el campo muestra el error y permite reintentar; un grupo vacío se indica en el propio campo.

El schema valida el formato del código (mayúsculas, números, guion bajo o guion, hasta 50 caracteres), la obligatoriedad y la cantidad de valores seleccionados. El editor permite configurar una longitud máxima menor cuando el destino del formulario la exige. No fija en el build qué códigos existen: la action que recibe el formulario en el servidor debe validar la pertenencia al catálogo y las reglas de negocio. Al editar un registro, los códigos guardados que ya no estén activos se conservan como no disponibles; en los campos de casillas pueden desmarcarse y, al quitarlos, desaparecen de las opciones y ya no se pueden volver a elegir. Los demás tipos los mantienen deshabilitados. Los campos paramétricos no admiten **Depende de**; para opciones dependientes o búsqueda en el servidor, usar **Por props**.

Una búsqueda en el servidor se conecta con una action que lista el recurso con su filtro de texto:

```tsx
options={{
  instructorId: {
    load: async ({ text }) => {
      const result = await searchInstructorsAction({ search: text })
      return result.status === 'success' ? result.data.map(item => ({ id: item.id, label: item.fullName })) : []
    },
    selected: record?.instructor ? [{ id: record.instructor.id, label: record.instructor.fullName }] : [],
  },
}}
```

Otras propiedades para estos formularios:

- **Convertir a mayúsculas** (texto): normaliza al escribir y el schema guarda el valor en mayúsculas.
- **Autocompletado del navegador** (texto): desactivarlo evita que el navegador sugiera los datos de quien llena el formulario, por ejemplo al registrar a otra persona.
- **Política de contraseñas del backend** (contraseña): valida con `passwordField` u `optionalPasswordField` de `shared/schemas/core/fields.ts`.
- **Hoy** como fecha mínima o máxima: el límite se calcula al validar, por ejemplo para una fecha de nacimiento.

## Condiciones y opciones dependientes

La sección **Condición** del inspector hace que un campo dependa del valor de otro:

| Disponible | Resultado |
| --- | --- |
| **Siempre** | El campo se muestra y se habilita siempre. |
| **Mostrar si…** | El campo solo aparece mientras se cumple la condición. |
| **Habilitar si…** | El campo siempre se ve, pero solo se puede editar mientras se cumple la condición. Un campo de archivo no se deshabilita. |

La condición usa los mismos criterios que **Obligatorio si…**: una casilla o un interruptor activado o desactivado, un texto o una opción igual o distinta de un valor, o un campo con valor. Mientras no se cumple, el campo vuelve a su valor por defecto y pierde su error, de modo que no se envía ni se valida un valor que no se ve. Un campo obligatorio con condición es obligatorio solo cuando la condición se cumple.

En cualquier campo de selección, **Depende de** elige un campo padre de un solo valor (otra lista o un grupo de radio):

- Las opciones se agrupan por la opción del padre a la que corresponden; solo se ofrecen las del valor elegido. **Agregar opción** crea una opción en el grupo correspondiente. El menú de cada opción permite moverla a otro grupo o quitarla. Una opción cuyo grupo ya no existe aparece en **Sin grupo** hasta moverla. Para opciones de la pantalla, asignar `parent` a cada una.
- Mientras el padre está vacío, el campo se deshabilita; un grupo de radio o de casillas lo indica en lugar de sus opciones. Cuando el padre cambia, el campo se vacía si su valor no pertenece al nuevo padre; un grupo de casillas conserva las opciones marcadas que sí pertenecen. Al editar un registro, el valor inicial se conserva.
- Con **Búsqueda en el servidor**, `load` recibe el valor del padre en `parent`, y el campo se vacía siempre que el padre cambia.

El editor rechaza las condiciones y dependencias que forman un ciclo, por ejemplo dos campos que se muestran uno según el otro.

En el código generado, los campos con condición van dentro de `FormWhen`, y `dependsOn` pasa al wrapper del campo:

```tsx
<FormWhen<CourseFormInput> name="venue" resetValue={courseFormDefaults.venue} when={values => values.modality !== 'VIRTUAL'}>
  <FormGrid.Item md={6}>
    <FormTextField<CourseFormInput> label="Sede" name="venue" textFieldProps={{ isRequired: true }} />
  </FormGrid.Item>
</FormWhen>
```

## Diseño responsive

Cada campo define cuántas de las 12 columnas ocupa en tres tamaños. Los tamaños dependen del ancho del contenedor del formulario, no del viewport, mediante container queries de Tailwind: el mismo formulario se adapta en una página, en un panel o en un modal.

| Tamaño | Ancho del formulario | Prop de `FormGrid.Item` |
|---|---|---|
| Compacto | menos de 576 px | `base` |
| Medio | desde 576 px | `md` |
| Amplio | desde 896 px | `lg` |

- Medio y Amplio heredan el ancho del tamaño anterior hasta que se les asigna uno propio; **Heredar** vuelve a la herencia.
- Cambiar el ancho de un tamaño no altera el ancho efectivo de los tamaños mayores.
- Los campos nuevos ocupan la fila completa; número, deslizador, lista, lista con búsqueda, fecha y hora ocupan media fila desde el tamaño medio, y el rango de fechas desde el tamaño amplio.
- El selector de tamaño sobre el lienzo cambia el tamaño que se edita y el ancho de la vista previa. La vista previa usa las mismas container queries que el código generado e indica el ancho real del formulario y el tamaño que resulta.

Cada campo del código generado va en un `FormGrid.Item` con solo los tamaños en los que cambia, por ejemplo `<FormGrid.Item md={6}>`.

Las reglas entre campos son de dos tipos:

- **Comparar campos**: igualdad o desigualdad entre campos de texto u opciones (por ejemplo, confirmar una contraseña) y orden entre números, fechas u horas (por ejemplo, fecha de fin posterior a la de inicio).
- **Obligatorio si…**: un campo pasa a ser obligatorio cuando otro está activado, tiene un valor concreto o no está vacío. "Tiene un valor concreto" aplica a campos de texto y de selección simple; en los demás se usa "tiene valor".

Las reglas se generan como `.refine(...)` del schema con `when: whenFieldsValid(...)`, de modo que se evalúan aunque otros campos del formulario tengan errores.

Al elegir una regla en la pestaña **Reglas** (por su encabezado o al editarla), el lienzo resalta los campos que usa con su papel: **campo** y **comparado con** en una comparación, **obligatorio** y **condición** en una regla de obligatoriedad. El resaltado se quita al elegir un campo o cambiar de pestaña.

## Archivos generados

Para un formulario `incident-report` de la feature `reports`:

| Archivo | Contenido | Al regenerar |
|---|---|---|
| `src/features/reports/forms/incident-report.form.json` | Spec del editor | Se reemplaza |
| `shared/schemas/reports/incident-report-form.schema.ts` | Schema, tipo, valores por defecto y conversiones del registro | Se reemplaza |
| `src/features/reports/components/incident-report-form.tsx` | Componente `ReportsIncidentReportForm` | Se reemplaza |
| `shared/contracts/reports.contracts.ts` | Contrato de la action | Se agrega una vez |
| `shared/schemas/reports/<action>.schema.ts` | Respuesta del endpoint, solo con **Endpoint** | Se agrega una vez |
| `server/actions/reports/reports.actions.ts` | Server action de ejemplo o desde el endpoint | Se agrega una vez |
| `src/features/reports/lib/reports.actions.ts` | Helper `createServerAction` | Se agrega una vez |

El spec es la fuente de verdad del schema y del componente: ambos llevan un encabezado que lo indica, y las ediciones manuales en ellos se pierden al regenerar. La lógica propia se agrega fuera de esos archivos, por ejemplo en la server action o en el componente que usa el formulario. El editor no sobrescribe un schema o componente con el mismo nombre que no haya generado él.

Si un CRUD usa el formulario, la vista previa compara sus campos con el contrato del recurso y avisa de los que el backend no acepta y de los que el alta exige y faltan (ver [Crear features](./crear-feature.md#cambios-posteriores-en-el-formulario)). Los avisos no impiden generar.

El schema exporta también el tipo `IncidentReportFormRecord` (el registro como lo intercambia un backend JSON, con fechas y horas en texto ISO y sin archivos) y dos conversiones: `toIncidentReportFormValues(registro)` para cargar un registro en el formulario y `toIncidentReportFormPayload(valores)` para enviarlo. El componente es solo el formulario, sin tarjeta ni título: el contenedor lo pone quien lo usa, como el modal que ya tiene título o un `SectionCard` en una página. Los bloques **Imports** y **Uso** del catálogo lo muestran dentro de un `SectionCard` con el título y la descripción del spec.

Con **Existente** no se genera ningún archivo de action. La action de ejemplo devuelve los valores recibidos; la implementación real se escribe en `server/actions` (ver [Server action](#server-action)).

Para reabrir un formulario, usar **Editar** en el catálogo de componentes. Si un archivo cambia en disco después de revisar el diff, la generación se cancela y pide revisarlo de nuevo.

Cambiar la feature o el nombre de un formulario existente no mueve sus archivos: genera otro formulario y conserva el anterior, que se elimina desde el catálogo de componentes. La vista **Código** lo advierte antes de generar.

## Generación desde la línea de comandos

El mismo generador funciona sin el editor a partir de un spec:

```bash
bun run generate:form -- --spec src/features/reports/forms/incident-report.form.json
```

Con `--dry-run` muestra los archivos que se crearían o modificarían sin escribirlos.

## Exclusión del build

- La ruta se registra en `src/app/router/app-manifests.ts` dentro de un bloque `#v-ifdef DEV` que elimina el plugin de compilación condicional. Ver [Compilación condicional](./compilacion-condicional.md).
- El endpoint que escribe y elimina archivos (`/__form-builder`) y los iconos del editor (`virtual:form-builder-icons`) los sirve un plugin de Vite con `apply: 'serve'`. No existen en el build ni en el BFF de Hono. Si el editor llegara a importarse desde código de producción, el build fallaría al no resolver el módulo virtual.
- Durante el build, Tailwind no escanea `src/dev`, así que las clases que solo usa el editor no entran al CSS.

## Seguridad del endpoint

Vite puede exponerse en la red local con `--host` (ver [Workflow diario](./workflow.md)), por eso el endpoint del editor:

- acepta solo conexiones desde el propio equipo (loopback) y con cabecera `Host` de loopback;
- exige en las escrituras una cabecera `Origin` del mismo servidor y cuerpo JSON, lo que impide que otra página abierta en el navegador dispare la petición;
- valida el spec con Zod, limita el tamaño de la petición y solo escribe en las rutas derivadas del nombre de la feature y del formulario;
- elimina solo formularios cuyo spec existe en `src/features/*/forms`, nunca rutas recibidas en la petición.

## Arquitectura

| Ubicación | Responsabilidad |
|---|---|
| `src/dev/form-builder/core` | Spec y su validación, anchos responsive, plan de validaciones, schema de vista previa y emisores de código. Sin dependencias del navegador ni de Node. |
| `src/dev/form-builder/state` | Store del editor con deshacer y rehacer, y operaciones puras sobre el spec. |
| `src/dev/form-builder/ui` | Interfaz del editor. |
| `scripts/_shared/form-builder-files.ts` | Plan de archivos, formato con Biome, escritura, listado de formularios y eliminación. |
| `scripts/_shared/form-action-files.ts` | Alta y baja del contrato, la server action y el helper de cliente. La baja usa el AST de TypeScript. |
| `scripts/_shared/nbase-form-fields.ts` | Campos del editor que representan el cuerpo de un endpoint del contrato. |
| `scripts/_shared/form-compatibility.ts` | Compatibilidad del formulario con las actions de su feature y los endpoints con cuerpo; la comparación está en `core/form-compatibility.ts`. |
| `scripts/vite/dev-tools-plugins.ts` | Plugin de Vite: endpoint de desarrollo, módulo virtual de iconos y exclusión de Tailwind en el build. |
| `scripts/vite/dev-tools-handlers.ts` | Manejadores del endpoint, cargados bajo demanda con `ssrLoadModule`: la configuración de Vite no importa el editor. |

El schema de la vista previa (`runtime-schema.ts`) y el código generado (`emit-schema.ts`) parten del mismo plan de validaciones. `tests/form-builder.test.ts` comprueba que ambos aceptan y rechazan las mismas entradas con los mismos mensajes.

Para agregar un tipo de campo:

1. Declarar su schema en `core/form-spec.ts` y su entrada en `core/field-catalog.ts`.
2. Planificar sus validaciones en `core/validation-plan.ts` y cubrirlas en `runtime-schema.ts` y `emit-schema.ts`.
3. Emitir el wrapper en `core/emit-component.ts` y renderizarlo en `ui/field-renderer.tsx` y en la maqueta de `ui/builder-canvas.tsx`.
4. Agregar sus ajustes en `ui/field-settings.tsx` y un caso en `tests/fixtures/form-builder-sample.ts`.
