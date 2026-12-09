# Mapa de flujo

**Desarrollo › Mapa de flujo** (`/__dev/flujo`, con `bun run dev`) muestra cómo se conecta la aplicación: qué pantallas abren qué modales, qué formularios usan, qué server actions llaman y a qué endpoints de NBase llegan esas actions. Se arma leyendo el código en cada carga, así que no hay una lista que mantener ni puede quedar desactualizado. La action de un formulario del [Editor de formularios](./editor-de-formularios.md) se puede cambiar desde el mapa; el resto de las conexiones se cambian en el código.

## Columnas

| Columna | Qué es | De dónde sale |
|---|---|---|
| Pantalla | Una ruta de los manifests con su componente | Los manifests de `src/features`; las rutas que comparten componente se muestran en un mismo nodo |
| Tabla | Un componente `components/*-table.tsx` | El `ariaLabel` de su `DataTable` |
| Modal | Un archivo `modals/*.modal.tsx` | Los textos del `title` de `defineFeatureModal` y, debajo, su clave |
| Formulario | Un componente `components/*-form.tsx` o generado por el editor | Los formularios del editor muestran su título |
| Action | Una server action, por su nombre de contrato | Los helpers de `lib/<feature>.actions.ts` que importa cada archivo |
| Endpoint | Un endpoint de NBase | Las llamadas de los servicios del BFF, como en [Contrato con el backend](./contrato-backend.md) |

Una flecha indica que un nodo usa a otro. Las columnas sin nodos no se muestran, y una flecha que salta columnas, como la de una pantalla a la action que carga su tabla, pasa por un hueco reservado en las columnas intermedias en lugar de cruzar por detrás de otro nodo. Los componentes intermedios, como una sección o un hook, no son nodos: lo que importan se atribuye al nodo que los contiene. Por ejemplo, **Roles** llega a su tabla, y la tabla abre el modal `admin.roleForm` y llama a las actions de carga, activación y eliminación.

## Uso

- **Feature** limita el mapa a las pantallas de una feature y todo lo que alcanzan, más los nodos de la feature que nada alcanza; **Mapa completo** muestra todo. Sin elección, se abre la primera feature.
- **Pantalla** limita el mapa a una sola pantalla y lo que alcanza. El panel de una pantalla también ofrece **Ver solo esta pantalla**.
- La feature y la pantalla quedan en la URL (`/__dev/flujo?feature=admin&pantalla=/admin/roles`), así que se conservan al recargar y se pueden compartir.
- Un clic en un nodo resalta su recorrido completo, desde las pantallas que llegan a él hasta los endpoints que alcanza, y abre un panel con sus rutas, su archivo y sus conexiones. Un clic en el fondo quita la selección.
- **Abrir en el editor de código** abre el archivo con el editor del sistema, mediante el endpoint `/__open-in-editor` de Vite.
- Un formulario del editor se abre en el [Editor de formularios](./editor-de-formularios.md) (`/__dev/formularios?editar=<feature>/<nombre>`).
- **Volver a leer el código** recarga el mapa después de cambios.
- El ícono de información junto a la leyenda resume estas acciones.

## Cambios del contrato

El mapa compara el contrato actual del backend con el snapshot, como la pantalla [Contrato del backend](./contrato-backend.md#detectar-cambios-del-backend), y marca los nodos afectados:

| Marca | Nodo | Cuándo |
|---|---|---|
| **Incompatible** | Endpoint | El backend tiene un cambio incompatible en ese endpoint, por ejemplo una longitud máxima menor. |
| **Revisar contrato** | Formulario o tabla | Una action que llama el nodo usa un endpoint incompatible, un formulario del editor no coincide con el contrato guardado (el endpoint al que envía o el CRUD que lo usa) o una tabla de CRUD no coincide con su listado. |

Solo cuentan las actions que el nodo llama: una tabla que abre el modal de un formulario no se marca por el endpoint de ese formulario. La línea **Afectados por el contrato del backend**, sobre el mapa, lista los nodos marcados del alcance; un clic selecciona el nodo. Su panel muestra cada cambio y el paso siguiente: adoptar el contrato con `bun run generate:nbase-api` y, en un formulario del editor, aplicar **Ajustar los campos al contrato**. Sin acceso al backend, el mapa lo indica y solo marca los formularios y tablas que no coinciden con el contrato guardado.

### Actualizar una tabla de CRUD

Una tabla generada por `generate:crud` se marca **Revisar contrato** cuando su listado no coincide con el contrato guardado. Su panel ofrece **Actualizar desde el contrato**, que muestra los cambios y su diff antes de escribir:

| Cambio del contrato | Elección | Archivos que cambian |
|---|---|---|
| Un campo ya no está en la respuesta | **Ahora se llama** uno de los campos nuevos, o **Se eliminó: quitar su columna**. Si un solo campo nuevo tiene el mismo tipo, se propone como nombre nuevo. | La fila (`*-crud.schema.ts`) y la columna. Al renombrar, también los accesos `item.<campo>` de la tabla, como los de los mensajes de confirmación. |
| Un campo nuevo en la respuesta | Se agrega a la fila; los que se pueden mostrar se eligen como columna. | La fila y, si se elige, la columna, con el formato del generador. |
| El backend admite o deja de admitir el orden de una columna | Ninguna. | `sortFields` del servicio y `allowsSorting` de la columna. |

El resto del código se conserva: una columna renombrada mantiene su encabezado y, si la columna quitada era el encabezado de fila, este pasa a la siguiente. El uso de un campo quitado fuera de su columna, o en otros archivos como el modal de edición, se ajusta a mano; `bun run check:types` lo marca. Un campo que cambia de tipo sin cambiar de nombre no se modifica: lo marca `nbaseResponse`. Solo se actualizan las tablas con el formato de `generate:crud`: servicio con `rowSchema` vinculado a un DTO, fila definida con `z.object` y columnas en la prop `columns`. `bun run generate:nbase-api` también lista las tablas que no coinciden.

## Agregar desde el mapa

**Agregar** abre el editor que corresponde con la feature del alcance ya elegida:

| Opción | Editor |
|---|---|
| Pantalla, Tabla, Modal, Action, Recurso, CRUD | [Generador de features](./generador-de-features.md), con ese bloque agregado (`/__dev/features?feature=<feature>&vista=agregar&bloque=<tipo>`) |
| Formulario | [Editor de formularios](./editor-de-formularios.md), con un formulario nuevo de esa feature (`/__dev/formularios?feature=<feature>`) |
| Nueva feature | Generador de features (`/__dev/features?vista=nueva`) |

En **Mapa completo**, el menú solo ofrece **Nueva feature**. Los editores reciben además `volver` con la URL del mapa: muestran **Volver al mapa de flujo** y, al generar, regresan al mismo alcance, que vuelve a leer el código. `volver` solo acepta rutas del mapa.

Los generadores crean el archivo, pero no lo importan en una pantalla existente. Lo nuevo aparece con la marca **Sin conexiones**. El panel de las tablas, los modales, los formularios y las actions muestra **Código para usarlo**: los `import` y el uso, cada uno con su botón **Copiar**, como en el [Catálogo de componentes](./catalogo-de-componentes.md).

## Conectar un formulario

Los formularios generados por el editor muestran un punto verde a la derecha. Al arrastrarlo, se marcan los nodos que pueden recibir la conexión:

- una **action** de la misma feature que recibe datos: el formulario la usa como **Existente**;
- un **endpoint** con cuerpo JSON y sin parámetros en la ruta: se genera una action nueva para ese endpoint, con un nombre sugerido.

Cada destino se compara con los datos del formulario, como en la sección [Server action](./editor-de-formularios.md#server-action) del editor. Mientras se arrastra, un destino compatible se marca en verde y uno con avisos en ámbar; uno incompatible queda atenuado con el motivo, por ejemplo los campos que le faltan, y no acepta la conexión. En el diálogo, **Conectar** se deshabilita si se elige un destino incompatible.

Al soltar, o con **Cambiar la action** en el panel del formulario, se abre el mismo selector de la sección [Server action](./editor-de-formularios.md#server-action) del editor, con los archivos que cambian y su diff. **Conectar** escribe los archivos y vuelve a leer el mapa. Los formularios escritos a mano no se conectan desde el mapa.

Un formulario de alta y edición sin action propia, como los de administración y los del CRUD, recibe `submitAction` del modal que lo usa (ver [Formularios que completa la pantalla](./editor-de-formularios.md#formularios-que-completa-la-pantalla)). La flecha a esa action sale del formulario, no del modal, salvo que el modal también use el helper fuera de la prop. Esa prop tiene prioridad, así que el diálogo avisa que la action conectada en el spec solo se usa donde no se pase.

## Convenciones

El mapa no distingue un componente escrito a mano de uno generado: reconoce la ubicación, el nombre y los `import` de cada archivo. Un componente que sigue estas convenciones aparece con sus conexiones.

| Nodo | Se reconoce cuando |
|---|---|
| Pantalla | Una ruta del manifest renderiza un componente exportado con nombre (`export function X` o `export const X`) desde un archivo de su feature. `lazyRoute` se reconoce; un `export default`, no. |
| Tabla | El archivo es `src/features/<feature>/components/<nombre>-table.tsx`, como los que crean `generate:table` y `generate:crud`. Su etiqueta es el `ariaLabel` de su `DataTable`. Una tabla escrita dentro de la página no es un nodo: sus conexiones salen de la pantalla. |
| Modal | El archivo es `src/features/<feature>/modals/<nombre>.modal.tsx`. Su etiqueta son los textos literales del `title` de `defineFeatureModal`, con "…" donde el título usa un valor (`Editar rol …`); si el título no tiene textos literales, por ejemplo porque lo arma una función, la etiqueta es su `key`. |
| Formulario | El archivo es `src/features/<feature>/components/<nombre>-form.tsx` o lo genera un spec de `src/features/<feature>/forms`. |
| Action | `src/features/<feature>/lib/<feature>.actions.ts` exporta su helper, aunque nada lo importe todavía, por ejemplo `export const saveRoleAction = createServerAction('admin.saveRole')`, con el nombre como texto literal (`createServerAction`, `createTableFetchAction`, `createNbaseListFetchAction` o `createTableMutationAction`). |
| Endpoint | La server action se define con `protectedAction(contracts.x, …)` o `publicAction(…)` y llama a `nbaseRequest` con método y ruta literales, directamente o desde un servicio importado con ruta relativa. |

Una flecha sale de un `import` estático con nombre desde una ruta relativa o `@/features/...`:

```ts
import { openRoleFormModal } from '../modals/role-form.modal'
import { saveRoleAction } from '../lib/admin.actions'
```

Renombrar con `as` se reconoce. `import()` dinámico, `import * as` e `import type` no crean conexiones. Un archivo que no es nodo, como una sección o un hook, se recorre y sus conexiones se atribuyen al nodo que lo importa.

Solo un formulario generado por el editor tiene el punto verde para conectarse desde el mapa: la conexión cambia su spec y lo regenera. La action de un formulario escrito a mano se cambia en su código.

## Límites

- Las conexiones salen de los `import` entre archivos de `src/features`. Un modal que se abre solo por su clave, sin importar su helper, aparece **Sin conexiones**. Las actions transversales cuyo helper está en `src/shared/lib`, como las de sesión (`auth-client.ts`) o preferencias (`preferences-sync.ts`), no aparecen.
- Una ruta cuyo componente no está entre los archivos de su feature se lista sobre el mapa, pero no se dibuja.
- Las herramientas de desarrollo no se incluyen.

## Arquitectura

| Ubicación | Responsabilidad |
|---|---|
| `src/dev/flow-map/core/flow-graph.ts` | Tipos del grafo, recorrido de un nodo, alcance por feature o pantalla, nodos afectados por el contrato, destinos de conexión de un formulario y ubicación en columnas. Sin dependencias del navegador ni de Node. |
| `src/dev/flow-map/ui` | Lectura de las rutas de los manifests en el navegador, nodo, línea entre columnas, diálogo de conexión y cliente del endpoint. |
| `src/dev/flow-map/flow-map-page.tsx` | Página con [React Flow](https://reactflow.dev) (`@xyflow/react`, dependencia de desarrollo). |
| `scripts/_shared/flow-map.ts` | Construcción del grafo: componentes de cada ruta, imports entre archivos, actions, endpoints y formularios y tablas que no coinciden con el contrato guardado. |
| `scripts/_shared/crud-table-sync.ts` | Comparación de una tabla de CRUD con su listado en el contrato y cambios en la fila, el servicio y la tabla. |
| `scripts/vite/dev-tools-handlers.ts` | Endpoints `POST /__flow-map/graph`, que recibe las rutas y devuelve el grafo, y `POST /__flow-map/table-sync` y `/table-sync/apply`, que preparan y escriben la actualización de una tabla. Los cambios del contrato salen de `/__nbase-contract/report`, y la conexión usa los endpoints del editor de formularios (`/__form-builder/plan` y `/apply`). |
