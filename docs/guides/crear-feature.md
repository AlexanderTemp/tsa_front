# Crear Features

Las features se crean con los comandos `generate:*` o con el [Generador de features](./generador-de-features.md), que usa los mismos generadores con una interfaz y vista previa del diff.

El generador crea una feature con:

- carpeta de feature
- página base
- `manifest.tsx`
- entrada en `src/shared/config/paths.ts`
- regeneración automática del registro de manifests
- scaffolding opcional de `schema + contract + server action + client helper`
- soporte para añadir nuevas actions sobre features ya existentes
- soporte para añadir páginas a features existentes con registro automático de ruta y manifest
- soporte para generar modales globales por feature
- soporte para generar tablas base por feature
- soporte para generar bloques compuestos tipo recurso
- soporte para generar un CRUD conectado al backend

## Uso

```bash
bun run generate:feature -- --name settings
```

Ejemplo con más opciones:

```bash
bun run generate:feature -- --name audit-log --title "Audit Log" --route /audit-log --section Admin --order 40 --icon page.dashboard --roles administrator
```

Ejemplo fuera de la navegación del shell:

```bash
bun run generate:feature -- --name login-audit --route /auth/login-audit --shell none --access protected --no-navigation
```

Ejemplo con action base:

```bash
bun run generate:feature -- --name reports --with-action --action-name load-summary
```

Agregar una action a una feature existente:

```bash
bun run generate:action -- --feature reports --name sync-status
```

Agregar una action que llama a un endpoint del backend, con los tipos del contrato:

```bash
bun run generate:action -- --list-endpoints
bun run generate:action -- --feature reports --name load-role --endpoint "GET /roles/{id}"
```

Agregar una página a una feature existente sin mostrarla en la navegación:

```bash
bun run generate:page -- --feature reports --name details --title "Detalle"
```

Agregar una página a la navegación del shell:

```bash
bun run generate:page -- --feature reports --name history --icon page.docs --section Reportes
```

Agregar un formulario base a una feature existente:

```bash
bun run generate:form -- --feature dashboard --name incident-report --with-action --with-date --with-file
```

Agregar un modal global a una feature existente:

```bash
bun run generate:modal -- --feature dashboard --name health-check --title "System Health"
```

Agregar una tabla base a una feature existente:

```bash
bun run generate:table -- --feature dashboard --name metrics --title "Metrics Overview"
```

Agregar un recurso compuesto a una feature existente:

```bash
bun run generate:resource -- --feature dashboard --name incidents --title "Incidents"
```

Agregar un CRUD conectado al backend, con el formulario base del contrato y una página en la navegación:

```bash
bun run generate:crud -- --feature catalog --name parametro --title "Paramétricas" --endpoint /parameters --roles administrator --with-page
```

Agregar un CRUD con un formulario del editor y columnas elegidas:

```bash
bun run generate:crud -- --feature catalog --name parametro --endpoint /parameters --form parametro --columns name,code,group
```

## Flags principales

- `--name`: nombre de la feature. Requerido.
- `--title`: título de la página y la ruta.
- `--route`: ruta absoluta.
- `--access`: `public | guest | protected`.
- `--shell`: `none | workspace | settings`.
- `--navigation` / `--no-navigation`: controla si crea item de navegación para el shell activo.
- `--with-action`: crea `schema + contract + server action + client helper`.
- `--action-name`: nombre base de la action generada.
- `--action-access`: acceso de la action generada. Si la feature es `guest`, la action se genera como `public`.
- `--with-resource`: integra en la página inicial un recurso con action, modal y tabla.
- `--resource-name`: nombre base del recurso generado. Default: igual a la feature.
- `--resource-title`: título visible del recurso. Default: igual al title de la feature.
- `--resource-access`: `public | guest | protected`. Default: hereda de `--access`.
- `--section`: sección de navegación. Default: `General`. En el manifest, un item de `navigation` sin `section` aparece al inicio del sidebar, sin título de sección (como la pantalla de inicio).
- `--order`: orden de navegación.
- `--icon`: ruta del icono dentro de `appIcons`. Ej: `page.dashboard`.
- `--permissions`: permisos del backend que se exigen (todos), separados por coma, por ejemplo `--permissions users:read`. Preferirlos a `--roles`.
- `--roles`: claves de `appRoles` separadas por coma.
- `--dry-run`: muestra lo que se generaría sin escribir archivos.

## Rutas, access y shells

Las rutas separan tres responsabilidades:

- `access`: define quién puede entrar. Valores: `public`, `guest`, `protected`.
- `shell`: define el marco visual/global. Valores base: `none`, `workspace`, `settings`.
- `element`: define la página concreta. No debería envolver layouts globales manualmente.

Ejemplo:

```tsx
defineFeatureManifest({
  feature: 'reports',
  defaults: {
    access: 'protected',
    shell: 'workspace',
  },
  routes: [
    {
      path: paths.reports.root,
      title: 'Reportes',
      element: <ReportsPage />,
    },
  ],
})
```

Si una feature tiene varias rutas con el mismo shell, usa `defaults` para evitar repetir configuración.

### Parámetros y query

- Una ruta con parámetros (`/reportes/:id`) se declara como otra entrada del manifest, sin `navigation`: el menú enlaza la ruta sin parámetros. Con `matchMode: 'prefix'`, el item del menú queda activo también en las rutas hijas.
- La página lee los parámetros con `useParams` y la query con `useSearchParams` de React Router, y arma los enlaces con `generatePath`.
- La URL la puede escribir cualquiera: validar los valores antes de usarlos (por ejemplo, con un schema de Zod que vuelve al valor por defecto) y mostrar un aviso si un parámetro no corresponde a nada.

La página **Ejemplos › Guía de textos** (`src/features/demo/pages/typography-guide-page.tsx`) muestra los tres casos.

## Agregar actions a una feature existente

`generate:action` trabaja sobre una feature ya creada y crea o actualiza:

- `shared/schemas/<feature>/<action>.schema.ts`
- `shared/contracts/<feature>.contracts.ts`
- `server/actions/<feature>/<feature>.actions.ts`
- `src/features/<feature>/lib/<feature>.actions.ts`

Flags:

- `--feature`: feature existente.
- `--name`: nombre de la action. Su clave (`loadRole`) no puede repetirse en otra feature: el registro de contratos combina todas las features por clave.
- `--endpoint`: endpoint del contrato de NBase que llama la action, como `"GET /roles/{id}"`. Sin él, la action devuelve datos de ejemplo.
- `--list-endpoints`: lista los endpoints que una action puede llamar, primero los que el BFF todavía no usa.
- `--access`: `public | protected`. Con `--endpoint` es siempre `protected`.
- `--permissions`: permisos del backend que se exigen (todos), separados por coma, por ejemplo `--permissions users:read`. Preferirlos a `--roles`.
- `--roles`: claves de `appRoles` autorizadas en el servidor para una action `protected`.
- `--dry-run`: preview sin cambios en disco.

### Actions desde un endpoint del backend

Con `--endpoint`, la action se genera a partir del contrato (`server/generated/nbase-openapi.json`):

| Archivo | Contenido |
| --- | --- |
| `shared/schemas/<feature>/<action>.schema.ts` | Schema zod de la entrada (parámetros de ruta, de consulta y campos del cuerpo, con las reglas de class-validator) y de la respuesta. |
| `shared/contracts/<feature>.contracts.ts` | Contrato con la respuesta tipada: `{ data: <Action>Result }`. |
| `server/actions/<feature>/<feature>.actions.ts` | `nbaseRequest` con la ruta tipada, el cuerpo con `satisfies NbaseSchema<'<Dto>'>` y la respuesta vinculada al DTO con `nbaseResponse`. |

Se ofrecen los endpoints que exigen sesión y usan JSON, o responden `204`. Los endpoints públicos de autenticación los maneja el BFF como sesión, y los que envían o reciben archivos (multipart, imágenes) necesitan código propio. Los permisos no figuran en el contrato: se declaran con `--permissions`, igual que en una action de ejemplo.

## Agregar páginas a una feature existente

`generate:page` crea la página, registra su ruta en `paths.ts` y actualiza el manifest de la feature. Si la feature define sus rutas en su propio `src/features/<feature>/paths.ts` (`export const <feature>Paths = { … }`), como `demo`, la ruta nueva se agrega ahí y el manifest usa `<feature>Paths.<página>`; así `bun run demo:remove` elimina la feature sin tocar `src/shared/config/paths.ts`.

Flags:

- `--feature`: feature existente.
- `--name`: nombre de la página.
- `--title`, `--description` y `--route`: metadata y ruta.
- `--access` y `--shell`: sobrescriben los defaults del manifest; si se omiten, se heredan.
- `--no-navigation`: no crea el item de navegación. Por defecto la página aparece en el menú, igual que la de una feature nueva.
- `--icon`, `--section` y `--order`: configuración del item de navegación.
- `--permissions`: permisos del backend que se exigen (todos), separados por coma, por ejemplo `--permissions users:read`. Preferirlos a `--roles`.
- `--roles`: claves de `appRoles` permitidas por el guard de ruta.
- `--no-index`: agrega `noindex` a los metadatos de la página para que los buscadores web no la indexen. No afecta a la búsqueda de la aplicación, que lista las rutas con item de navegación.
- `--dry-run`: preview sin cambios en disco.

## Agregar formularios a una feature existente

`generate:form` crea:

- `shared/schemas/<feature>/<name>-form.schema.ts`
- `src/features/<feature>/components/<name>-form.tsx`
- opcionalmente, con `--with-action`, también actualiza:
- `shared/contracts/<feature>.contracts.ts`
- `server/actions/<feature>/<feature>.actions.ts`
- `src/features/<feature>/lib/<feature>.actions.ts`

Flags:

- `--feature`: feature existente.
- `--name`: nombre base del formulario.
- `--title`: título visible del scaffold.
- `--with-action`: conecta el formulario a una server action generada.
- `--action-name`: override del nombre de la action. Default: `submit-<name>`.
- `--access`: `public | protected`.
- `--permissions`: permisos del backend que se exigen (todos), separados por coma, por ejemplo `--permissions users:read`. Preferirlos a `--roles`.
- `--roles`: claves de `appRoles` autorizadas en la action generada con `--with-action`.
- `--with-date`: agrega un `FormDatePicker` al scaffold.
- `--with-file`: agrega un `FormFileField` al scaffold.
- `--dry-run`: preview sin cambios en disco.

El formulario generado ya sale con:

- `AppForm`
- wrappers compartidos (`FormTextField`, `FormPasswordField`, `FormTextArea`, `FormSelect`, `FormRadioGroup`, `FormCheckbox`, `FormSwitch`, `FormFileField`)
- ejemplo de `normalize`
- ejemplo de `onValueChange` para side effects seguros

## Agregar modales a una feature existente

`generate:modal` crea:

- `src/features/<feature>/modals/<name>.modal.tsx`
- regeneración automática del registry de modales

Flags:

- `--feature`: feature existente.
- `--name`: nombre del modal.
- `--title`: título visible.
- `--size`: `xs | sm | md | lg | xl | 2xl | 3xl | 4xl | 5xl | cover | full`.
- `--presentation`: `drawer | modal`. Por defecto, `drawer` a la derecha.
- `--placement`: `auto | top | center | bottom`; solo con `--presentation modal`.
- `--backdrop`: `opaque | blur | transparent`.
- `--dry-run`: preview sin cambios en disco.

El modal generado exporta:

- descriptor default para el registry
- helper `openXModal(...)` para abrirlo vía `modalStore`

Convención:

- el shell del modal vive en `ModalHost`
- cada feature modal define solo `title`, `description`, `body` y, si hace falta, `footer`
- los archivos en `src/features/**/modals` no deben construir `Modal.*` ni `Drawer.*` (`Dialog`, `Header`, `Body`, `Footer`)

### Modal o drawer

`ModalHost` muestra cada modal como drawer a la derecha por defecto. Con `presentation: 'modal'` lo muestra como ventana centrada, con el mismo título, cuerpo y pie. La opción se fija en la definición (`options`) o al abrirlo, y la del momento de apertura tiene prioridad:

```tsx
openDemoHealthCheckModal(undefined, { presentation: 'modal', size: 'sm' })
```

| Opción | Modal | Drawer |
| --- | --- | --- |
| `presentation` | `'modal'` | `'drawer'` (por defecto) |
| `placement` | `auto`, `top`, `center` o `bottom` | No aplica |
| `drawerPlacement` | No aplica | `right` (por defecto), `left`, `top` o `bottom` |
| `size` | Ancho máximo: `xs` 20rem, `sm` 24rem, `md` 32rem (por defecto), `lg` 40rem, `xl` 48rem, `2xl` 56rem, `3xl` 64rem, `4xl` 72rem, `5xl` 80rem; `cover` y `full` ocupan la pantalla | Ancho del drawer lateral, con la misma escala; `cover` 56rem y `full` toda la pantalla; sin valor, el ancho por defecto de HeroUI |
| `isDismissable`, `isKeyboardDismissDisabled`, `backdropVariant` | Sí | Sí |

El drawer sirve para detalles o formularios largos que conviene revisar sin perder de vista la página; para confirmaciones breves, usar `presentation: 'modal'`. Al cerrarse, ambos animan su salida.

En pantallas de hasta 768 px, el drawer se abre desde abajo, con los márgenes y las esquinas redondeadas del modal y desplazamiento interno; `drawerPlacement` y `size` no se aplican. En esas pantallas, el fondo del modal y del drawer se difumina si no se indica `backdropVariant`. Una ventana abierta cambia de posición al cruzar ese ancho, por ejemplo al girar una tablet, sin perder lo escrito.

## Agregar tablas a una feature existente

`generate:table` crea `src/features/<feature>/components/<name>-table.tsx`. Con `--action`, la tabla carga sus datos con una action de la feature que llama a un listado paginado de NBase; sin ella, usa datos locales de ejemplo en el mismo archivo.

```bash
bun run generate:action -- --feature capacitaciones --name list-instructors --endpoint "GET /instructors"
bun run generate:table -- --feature capacitaciones --name instructores --title "Instructores" --action listInstructors --columns fullName,email,specialty
```

Flags:

- `--feature`: feature existente.
- `--name`: nombre base de la tabla.
- `--title`: título de referencia para el scaffold.
- `--action`: clave de una action de la feature que llama directamente a un listado paginado de NBase (`GET` con `{ items, meta }` e `id` en cada fila).
- `--columns`: campos de la fila que muestra la tabla con `--action`. Default: los tres primeros.
- `--dry-run`: preview sin cambios en disco.

Con `--action`, el generador agrega `<action>TableAction = createNbaseListFetchAction('<feature>.<action>')` en `lib/<feature>.actions.ts` y toma del contrato del endpoint:

- una columna por campo elegido, con el formato de su tipo (fecha, número, lista);
- el orden en las columnas cuyo campo admite `sort`;
- el buscador, si el endpoint recibe `search`;
- la columna de estado y el filtro "Todos / Activos / Inactivos", si la fila tiene `isActive` y el endpoint lo recibe como filtro.

Sin `--action`, la tabla usa `useDataTable` + `DataTable` con columnas de texto, fecha y estado sobre datos de ejemplo. Para conectarla al backend después, reemplazar `localItems` por `fetchAction` (ver [Tablas](./tablas.md)).

## Agregar recursos a una feature existente

`generate:resource` compone varios generadores y crea:

- `shared/schemas/<feature>/load-<resource>.schema.ts`
- actualizaciones en `shared/contracts/<feature>.contracts.ts`
- actualizaciones en `server/actions/<feature>/<feature>.actions.ts`
- actualizaciones en `src/features/<feature>/lib/<feature>.actions.ts`
- `src/features/<feature>/modals/<resource>-details.modal.tsx`
- `src/features/<feature>/components/<resource>-table.tsx`
- `src/features/<feature>/components/<resource>-workspace.tsx`

Flags:

- `--feature`: feature existente.
- `--name`: nombre base del recurso.
- `--title`: título visible del recurso.
- `--access`: `public | protected`.
- `--action-name`: override para la action base. Default: `load-<resource>`.
- `--modal-name`: override para el modal. Default: `<resource>-details`.
- `--table-name`: override para la tabla. Default: `<resource>`.
- `--with-page`: registra en `/<feature>/<resource>` una página que muestra el recurso.
- `--dry-run`: preview sin cambios en disco.

El `workspace` generado es un bloque listo para importarse en una página que conecta la action tipada (el resultado se muestra como toast), el modal global y la tabla base.

## Generar un CRUD

`generate:crud` crea un flujo protegido y conectado al backend con:

- schemas y contratos compartidos para listar, guardar y eliminar
- servicio HTTP con paginación delegada al backend
- server actions y helpers tipados del cliente
- tabla remota (`components/<name>-table.tsx`) con una columna por campo elegido de la fila del listado, menú de acciones por fila y botón "Agregar"
- modal global para alta y edición con el formulario del editor
- confirmación de la eliminación con `appToast.confirmAction`
- con `--with-page`, la página que muestra la tabla, con el título de la ruta como encabezado (`panel: true`)

El CRUD se genera a partir del contrato del recurso:

- **Columnas y filas**: salen de la respuesta del listado. El schema del CRUD (`<name>RowSchema`) describe la fila con los tipos del DTO y el servicio la valida con `nbaseResponse`, así que `tsc` señala un cambio del DTO al regenerar el contrato. `--columns` elige los campos de la fila; sin él se muestran los tres primeros.
- **Formulario base**: sin `--form`, se genera en `src/features/<feature>/forms/<name>.form.json` con los campos del cuerpo del alta (o de la edición, si el recurso solo se edita): tipo de campo, obligatorios, longitudes, rangos, patrones, opciones de los enums y el `example` de cada propiedad como placeholder. Las etiquetas de los campos y de las columnas toman el `title` que el contrato declara para cada propiedad; sin él, derivan del nombre del campo (`sortOrder` → "Sort order"). Las opciones de un enum muestran su valor. Unas y otras se ajustan en el [editor de formularios](./editor-de-formularios.md) y se regenera el formulario con `generate:form -- --spec <archivo>`. Un correo o un enlace (`format: email` o `uri`) se genera como campo de una línea aunque su longitud máxima supere los 255 caracteres; el resto del texto largo, como área de texto. Una lista de UUID se convierte en selección múltiple con opciones provistas por la pantalla. Si el cuerpo exige un campo que el formulario no puede representar, como un objeto anidado, el generador lo indica y pide un formulario del editor; si el campo es opcional, lo omite y lo avisa. El editor de formularios aplica los mismos criterios en **Desde el contrato** (ver [Campos desde el contrato](./editor-de-formularios.md#campos-desde-el-contrato)).
- **Formulario del editor**: usar `--form` para reutilizar un formulario generado de la feature. Para los campos con origen **Por props**, configurar un proveedor de opciones. Si tiene campos que el contrato no acepta o le faltan campos que el alta exige, el generador lo avisa sin impedir la generación.
- **Cuerpo de las peticiones**: el servicio envía solo los campos que acepta cada DTO (`createBody` y `updateBody`), porque NBase rechaza los demás; por ejemplo, la edición de una paramétrica no envía el grupo ni el código. Los campos vacíos no se envían, salvo los anulables de la edición, que se envían como `null` para vaciar el valor (`toNbaseBody`).

El modal carga el registro con `toXFormValues(withoutNulls(record))` y el servicio lo envía con `toXFormPayload`, así que las fechas y horas viajan como texto ISO.

### Opciones dinámicas del formulario

El generador busca el módulo indicado en **Proveedor de opciones** o `--form-options`. Con el campo vacío, busca `lib/<formulario>-options.ts` en la feature y después consulta el registro del recurso en `scripts/crud-option-providers.json`.

Para compartir un proveedor entre formularios, registrar el endpoint, la ruta del módulo desde la raíz del proyecto y las claves de catálogo que devuelve. El generador usa esa entrada cuando cubre todas las claves del formulario.

```json
{
  "/warehouses": {
    "module": "src/features/catalogs/lib/branch-options.ts",
    "catalogs": ["branchIds"]
  }
}
```

El módulo exporta por defecto una función que recibe la fila del listado al editar y `undefined` al crear. Devuelve, de forma síncrona o asíncrona, la prop `options` del formulario. Cada propiedad corresponde a una clave del catálogo. La selección múltiple recibe opciones con `id` y `label`, y el grupo de casillas usa `value` y `label`. Para búsqueda en el servidor, devolver `{ load, selected }` en la clave correspondiente.

Antes de generar archivos, la vista previa comprueba el tipo que devuelve el proveedor. Cada clave debe entregar una lista o una búsqueda en el servidor, según la configuración del campo.

Si los valores de la fila necesitan una conversión, el módulo puede exportar `mapRecord(record)`. El resultado se combina con la fila antes de convertirla a valores iniciales. Por ejemplo, un campo `branchIds` se puede llenar a partir de `record.branches.map(branch => branch.id)`.

El [proveedor de roles de administración](../../src/features/admin/lib/user-role-options.ts) es un ejemplo de ambos exports. Está registrado para `/users`.

```bash
bun run generate:crud -- --feature admin --name cuenta --endpoint /users --permissions users:read --manage-permissions users:manage
```

### Cambios posteriores en el formulario

El formulario del CRUD se edita en el editor de formularios y se regenera; el modal usa la versión nueva sin cambios. Al regenerarlo, el editor compara sus campos con el contrato de los CRUD que lo usan y avisa de las diferencias.

| Cambio | Efecto |
| --- | --- |
| Agregar un campo que el contrato acepta | Se envía: `createBody` y `updateBody` listan todos los campos de los DTO. |
| Agregar un campo que el contrato no acepta | Llega validado a la server action y al servicio, pero `toNbaseBody` no lo envía. |
| Quitar un campo opcional | Deja de enviarse. |
| Quitar un campo que el alta exige | El backend rechaza el alta (`400`) salvo que el servicio complete el valor. |

Si el backend cambia las reglas de un campo, por ejemplo una longitud máxima menor, `bun run generate:nbase-api` lista el formulario y el editor ofrece **Ajustar los campos al contrato** en el grupo **CRUD** de la pestaña **Formulario**. Después se regenera el formulario. Si cambian los campos del listado o su orden, el comando también lista la tabla, y el [Mapa de flujo](./mapa-de-flujo.md#actualizar-una-tabla-de-crud) la actualiza con **Actualizar desde el contrato**.

Un campo que no es del backend sirve para preparar o validar datos antes del envío, por ejemplo una confirmación o un dato del que se deriva otro campo. Leerlo de `input` en la server action o en `saveX` del servicio y agregar al cuerpo los valores que se calculen a partir de él.

La tabla y el servicio se generan una sola vez: una columna nueva se agrega a mano en la tabla, y un campo nuevo del contrato (después de `bun run generate:nbase-api`), en `createBody` o `updateBody`.

El recurso debe existir en el contrato del backend con un listado paginado; si no lo tiene, el generador lo indica y lista los recursos disponibles. Las demás operaciones son opcionales: el CRUD genera solo las que el contrato publica para el recurso. El servicio usa las rutas tipadas del contrato, con el nombre de parámetro que este declara. Para un recurso que el backend todavía no publica, generar actions de ejemplo y el CRUD cuando el contrato lo incluya (`bun run generate:nbase-api`).

El recurso sigue las convenciones de NBase:

| Operación | Petición | Respuesta | Sin la operación |
| --- | --- | --- | --- |
| Listar | `GET <endpoint>?page=&limit=&search=&sort=` | `{ items, meta: { total } }` | Requerida |
| Crear | `POST <endpoint>` | El registro creado | Sin botón "Agregar" |
| Actualizar | `PATCH <endpoint>/<id>` | El registro actualizado | Sin "Editar" en las filas |
| Eliminar | `DELETE <endpoint>/<id>` | Sin cuerpo (`204`) | Sin "Eliminar" en las filas |

Sin alta ni edición, el CRUD no genera modal y la tabla es de solo lectura. En NBase la eliminación es lógica: el registro se conserva en la base de datos, pero deja de aparecer en las respuestas y no se puede restaurar desde la aplicación.

Inactivar es una operación distinta y reversible. Cuando el contrato la publica, el CRUD la incluye:

| Contrato | Tabla |
| --- | --- |
| La fila del listado tiene `isActive` | Columna de estado |
| `GET <endpoint>` acepta el parámetro `isActive` | Filtro "Todos / Activos / Inactivos" |
| El cuerpo de `PATCH <endpoint>/<id>` acepta `isActive` | "Activar" o "Inactivar" en las filas, con confirmación |

El servicio usa `nbaseRequest` (`server/utils/nbase-client.ts`) y las server actions devuelven los errores del backend con su mensaje. Son ordenables las columnas con un valor simple cuyo campo admite el parámetro `sort` del listado según el contrato (`@SortQuery` en NBase); envían `sort=<campo>` o `sort=-<campo>` (`sortFields` en el servicio).

Flags:

- `--feature`: feature existente.
- `--name`: nombre singular del recurso.
- `--title`: título visible.
- `--endpoint`: recurso del contrato de NBase con listado paginado, como `/parameters`.
- `--form`: formulario del editor con los campos. Sin este flag se genera uno base desde el contrato.
- `--form-options`: ruta del módulo de opciones relativa a la feature, por ejemplo `lib/report-options.ts`. Si se omite, se busca `lib/<formulario>-options.ts` y después el proveedor registrado del recurso.
- `--columns`: campos de la fila del listado que se muestran en la tabla, separados por coma. Default: los tres primeros.
- `--with-page`: crea la página `/<feature>/<name>` con el CRUD y un item de navegación.
- `--section` y `--icon`: sección e ícono del item de navegación de esa página.
- `--permissions`: permisos del backend para consultar (todos), separados por coma: se exigen en la página y en la carga de la tabla. Preferirlos a `--roles`.
- `--manage-permissions`: permisos para crear, editar, activar y eliminar (todos). La tabla generada usa `useCanAccess` para ocultar "Agregar" y el menú de cada fila a quien no los tiene. Sin este flag, esas operaciones exigen los de `--permissions` y la tabla muestra siempre sus acciones.
- `--roles`: claves de `appRoles` autorizadas en la página y en todas las acciones del CRUD.
- `--dry-run`: preview sin cambios en disco.

Por ejemplo, para un recurso `/reports` con los permisos `reports:read` y `reports:manage` en el backend:

```bash
bun run generate:crud -- --feature reportes --name reporte --endpoint /reports --permissions reports:read --manage-permissions reports:manage --with-page
```

## Convención actual

- una feature nueva genera una sola ruta raíz
- la página de la feature se registra con lazy loading por defecto desde el manifest
- las rutas con shell declaran `panel: true`: el título y la descripción de la ruta se muestran como encabezado y la página empieza con un `SectionCard` que se reemplaza por el contenido real (ver [Componentes de página](./componentes-de-pagina.md))
- si el `shell` es `workspace` o `settings`, se crea también `navigation` para que el shell la renderice en su navegación
- para una página fuera de la navegación del shell, usar `--no-navigation`
- para icono en la navegación, usar `--icon <grupo.nombre>`; ejemplo: `--icon page.dashboard`
- el `path key` se deriva del nombre de la feature en `camelCase`
- las rutas viven en `src/shared/config/paths.ts`: el shell, los guards y otras features las usan sin importar una feature. Solo una feature pensada para eliminarse entera, como `demo`, define las suyas en `src/features/<feature>/paths.ts`
- con `--with-action`, también se generan archivos en `shared/contracts`, `shared/schemas`, `server/actions` y `src/features/<feature>/lib`
- `generate:feature --with-action` usa el mismo generador que `generate:action`, así que una feature nueva y una feature existente comparten el mismo scaffold de actions
- `generate:feature --with-resource` usa el generador de `generate:resource`, así que una feature nueva puede salir ya con un bloque funcional de trabajo
- todos los comandos calculan los archivos antes de escribirlos: si alguno falla, no se escribe ninguno
- `generate:form` genera formularios alineados con la política del framework y evita imports directos de primitivas base fuera de `src/shared/ui/form`
- los scaffolds usan los componentes base de `src/shared/ui` y no agregan clases visuales propias
- los modales globales viven en `src/features/<feature>/modals/*.modal.tsx` y el registry se genera solo
- las [convenciones del mapa de flujo](./mapa-de-flujo.md#convenciones) describen qué ubicaciones, nombres e imports conectan pantallas, modales, formularios y actions
- las tablas se arman con `useDataTable` + `DataTable` y columnas declaradas en línea
- los iconos deben salir del catálogo `appIcons` y renderizarse con `AppIcon` desde `src/shared/ui/icon`

Ejemplo:

- `--name user-settings`
- genera `src/features/user-settings`
- agrega `paths.userSettings.root`
