# Generador de features

El generador de features crea una feature o agrega bloques a una existente con los mismos generadores que los comandos `generate:*`, pero desde una interfaz con vista previa: se configuran las opciones, se revisa el diff de cada archivo y se genera todo de una vez.

Como el editor de formularios, existe solo en desarrollo y no forma parte del build de producción.

Las herramientas de desarrollo (generador de features, catálogo de componentes, catálogo de iconos, contrato del backend y mapa de flujo) comparten una barra superior con pestañas para pasar de una a otra, la búsqueda global de la aplicación (`Ctrl+K`) y el cambio de tema claro u oscuro. En pantallas angostas, las pestañas pasan a un menú junto al título. La lista de features se puede filtrar por nombre o ruta.

## Uso

1. Ejecutar `bun run dev`.
2. Abrir `/__dev/features` o buscar "Generador de features" en la búsqueda global.
3. Elegir **Nueva feature** o **Agregar bloques** en una feature existente.
4. Completar los datos de la feature nueva (nombre, título, ruta, acceso, shell, navegación, permisos y roles) y agregar bloques.
5. Revisar la lista de archivos y el diff de cada uno, y pulsar **Generar**.

Los campos que dependen del nombre (título, ruta, endpoint, nombres derivados) lo siguen mientras no se editen a mano. Los errores de validación aparecen junto a cada campo; los conflictos con archivos existentes, en la vista previa, indicando el bloque que los produce.

`/__dev/features?feature=<feature>&vista=agregar&bloque=<tipo>` abre la feature con ese bloque ya agregado (`page`, `table`, `modal`, `action`, `resource` o `crud`). El [Mapa de flujo](./mapa-de-flujo.md#agregar-desde-el-mapa) lo usa con `volver` para regresar al mapa al generar.

Al terminar, la vista muestra los archivos escritos y enlaces a las rutas nuevas. Generar rutas recarga la aplicación, así que la vista pasa a "Agregar a la feature" para seguir trabajando sobre ella.

## Bloques

| Bloque | Genera | Comando equivalente |
|---|---|---|
| Página | Componente, ruta en `src/shared/config/paths.ts` o en el `paths.ts` propio de la feature, registro en el manifest e item de navegación (se puede quitar) | `generate:page` |
| CRUD | Schema de las actions, contrato, servicio del backend, server actions, helpers de cliente, tabla, modal de alta y edición y, opcionalmente, una página. Incluye las operaciones que el contrato publica para el recurso | `generate:crud` |
| Recurso | Action de carga, modal de detalle, tabla local y un workspace que los combina | `generate:resource` |
| Action | Schema, contrato, server action y helper de cliente; con un endpoint del backend, tipados con el contrato | `generate:action` |
| Modal | Modal registrado en el host global con su helper `openXModal` | `generate:modal` |
| Tabla | Tabla remota sobre una action que lista desde el backend, con las columnas del contrato, o tabla local con datos de ejemplo | `generate:table` |

Una feature nueva genera su página inicial, el manifest y la entrada en `src/shared/config/paths.ts`, igual que `generate:feature`.

Las tablas, los modales y las actions se generan sin importarse en una pantalla. El [Catálogo de componentes](./catalogo-de-componentes.md) muestra el código para colocarlos.

## Action desde un endpoint del backend

El bloque Action ofrece los endpoints del contrato de NBase, con búsqueda por método, ruta o descripción. Primero aparecen los que el BFF todavía no usa; los demás llevan la marca "en uso". Al elegir uno, la action pasa a ser protegida y se propone un nombre que no repite la clave de otra action. Con "Sin endpoint", la action devuelve datos de ejemplo. El código generado se describe en [Crear features](./crear-feature.md#actions-desde-un-endpoint-del-backend).

## Tabla desde una action del backend

En el bloque Tabla, **Datos** ofrece las actions de la feature que llaman directamente a un listado paginado de NBase (`GET` con `{ items, meta }` e `id` en cada fila), junto con las de los bloques Action de la misma generación con un endpoint de ese tipo, marcadas como "bloque nuevo". Para tener una, se agrega un bloque Action con el endpoint del listado, por ejemplo `GET /parameters`. Una action que llega al backend a través de un servicio, como la carga de la tabla de un CRUD, no aparece.

Con una action elegida, la tabla se genera desde el contrato del endpoint:

- Las columnas se eligen entre los campos de la fila, igual que en el CRUD; sin selección, se usan las tres primeras.
- Las columnas cuyo campo admite el parámetro `sort` se pueden ordenar.
- Hay buscador si el endpoint recibe `search`, y filtro "Todos / Activos / Inactivos" si la fila tiene `isActive` y el endpoint lo recibe como filtro.

Con "Datos de ejemplo", la tabla es local, con datos en el mismo archivo.

## CRUD con formularios del editor

El recurso del backend se elige entre los del contrato que tienen listado paginado; cada opción indica las operaciones que el CRUD incluirá.

Los campos del formulario de alta y edición salen del contrato o de un formulario del [editor de formularios](./editor-de-formularios.md):

- **Formulario base desde el contrato**: crea un formulario con los campos del cuerpo del alta, con sus tipos y validaciones; las etiquetas salen del `title` de cada campo del contrato; luego se puede abrir en el editor, ajustar las etiquetas y las opciones, y regenerarlo.
- **Formulario existente**: usa uno ya generado de la feature; la vista previa avisa si tiene campos que el contrato no acepta o si le faltan campos que el alta exige. El enlace "Diseñar un formulario en el editor" abre el editor con la feature y el nombre del CRUD, y sin action propia, porque el CRUD guarda con la suya.

El formulario base convierte las listas de UUID en campos de selección múltiple. **Proveedor de opciones** permite indicar el módulo que carga los catálogos. Con el campo vacío, el generador busca `lib/<formulario>-options.ts` en la feature y después el proveedor registrado para el recurso. Consultar [Opciones dinámicas del formulario](./crear-feature.md#opciones-dinámicas-del-formulario).

Un recurso de solo lectura no usa formulario.

El acceso se define en dos grupos: los **permisos para consultar** se exigen en la página y en la carga de la tabla, y los **permisos para modificar**, en el alta, la edición, la activación y la eliminación. Con permisos para modificar, la tabla oculta "Agregar" y el menú de cada fila a quien no los tiene; sin ellos, todas las operaciones exigen los permisos para consultar. Los roles se aplican a todo el CRUD.

El CRUD usa el componente del formulario dentro de su modal, que pone el título, y las conversiones del schema del formulario: `toXFormValues` para editar un registro y `toXFormPayload` para enviarlo al backend con las fechas y horas en texto ISO. Como esas conversiones se regeneran con el formulario, siguen al día si se agregan campos.

Las columnas de la tabla se eligen entre los campos de la fila del listado del contrato con un valor simple (texto, número, booleano, fecha o lista de valores); la primera es la cabecera de la fila y nombra el registro al editarlo o eliminarlo. El estado (`isActive`) se muestra en su propia columna. Los campos de archivo del formulario no se envían al backend en el JSON del registro: las cargas requieren un endpoint propio.

Las columnas, la tabla, el modal y el servicio se generan una sola vez. El formulario se puede editar y regenerar después; los efectos de agregar o quitar campos se describen en [Crear features](./crear-feature.md#cambios-posteriores-en-el-formulario).

## Seguridad y consistencia

- Los archivos se escriben todos o ninguno, formateados con Biome. Si alguno cambió en disco después de la vista previa, la generación se cancela y pide revisarla de nuevo.
- El servidor recalcula el plan a partir de las opciones: el navegador nunca envía el contenido que se escribe.
- El endpoint `/__feature-builder` aplica las mismas protecciones que el del editor de formularios: solo conexiones del propio equipo, `Host` de loopback, `Origin` del mismo servidor y cuerpo JSON validado con Zod.
- Después de escribir se regeneran los registros de rutas, modales y actions (`generate:codegen`).

## Arquitectura

| Ubicación | Responsabilidad |
|---|---|
| `scripts/_shared/generators` | Un generador por tipo de bloque. Calculan los archivos sobre un espacio de trabajo virtual que combina el disco con lo ya planificado, sin escribir. |
| `scripts/generate-*.ts` | Comandos de consola: leen los argumentos, aplican los valores por defecto y usan los mismos generadores. |
| `src/dev/feature-builder/core` | Esquemas de las opciones de cada generador y valores iniciales del editor. |
| `src/dev/feature-builder/ui` | Interfaz del generador. Reutiliza los controles y el visor de diff del editor de formularios. |
| `scripts/vite/dev-tools-plugins.ts` | Plugin de Vite: monta los endpoints de ambos editores y aplica las protecciones de origen. |
| `scripts/vite/dev-tools-handlers.ts` | Manejadores de los endpoints. Vite los carga bajo demanda (`ssrLoadModule`), así que los cambios en los generadores se aplican sin reiniciar el servidor. |

Al encadenar generadores (una feature con un CRUD y una página, por ejemplo), cada uno lee lo que planificaron los anteriores, así que el resultado es el mismo que ejecutar los comandos en orden.
