# Arquitectura

Frontend ADAS 3 combina un cliente React con un BFF en Hono que expone `server actions` tipadas. Esta guía resume las decisiones que sostienen la base; la ubicación de cada archivo está en [Workflow diario](./workflow.md).

## Principios

- La seguridad vive en el servidor. El cliente refleja el estado de sesión, pero no decide permisos.
- Cada feature es autocontenida: rutas, navegación, panel, modales y acciones se declaran dentro de su carpeta y el codegen las registra.
- Crear una página, acción, formulario, modal o tabla requiere el menor número de pasos manuales posible. Los generadores de `scripts/` producen la estructura base.
- HeroUI v3 se usa de forma nativa, con wrappers propios solo donde agregan comportamiento (formularios, tablas, modales, toasts).
- El estado global es serializable: los stores no guardan `ReactNode` ni funciones de render.

## Estado

| Tipo de estado | Herramienta | Ejemplos |
|---|---|---|
| Estado global de aplicación e interfaz | `@xstate/store` | sesión, navegación, modales, búsqueda, tema, estilo visual |
| Datos remotos y caché | `SWR` | consultas, tablas con `useDataTable` |
| Estado local de un componente | `useState` / React Hook Form | formularios, controles |

Cada store de `src/shared/stores` expone acciones imperativas (`navigationActions.setModuleBadge(...)`) y un hook con selector (`useNavigationSelector(snapshot => ...)`), de modo que se puede leer y actualizar dentro y fuera de React y solo se vuelven a renderizar los consumidores afectados.

Los datos remotos no se copian a un store global.

## Memoización

Por defecto no se usan `useMemo`, `useCallback` ni `memo`: un cálculo directo en el render es más simple y, con los volúmenes de una pantalla operativa, igual de rápido. Se usan solo cuando hay un motivo concreto:

- **Cálculo costoso**: resaltar código, filtrar u ordenar miles de filas en el navegador.
- **Identidad estable**: el valor de un contexto, una dependencia de `useEffect` o una prop de un componente memorizado que de otro modo cambiaría en cada render.

Reglas:

- Las dependencias incluyen todo lo que el cálculo lee. Un `useMemo` que lee un store con `getXSnapshot()` sin suscribirse queda desactualizado: leer el store con su selector (`useNavigationSelector`, `usePreferencesSelector`) y usar ese valor.
- Memorizar sobre un objeto o arreglo que se crea de nuevo en cada render (un literal en línea, el resultado de un `map`) no evita nada; en ese caso, calcular directo.
- Los selectores de los stores devuelven solo lo que el componente usa (`snapshot => snapshot.modules`, no `snapshot => snapshot`), para no volver a renderizar con cambios ajenos.
- `use` como prefijo se reserva para hooks; un booleano o una opción no se llaman `useAlgo`.

El proyecto no usa React Compiler: con `@vitejs/plugin-react` requiere Babel, que alarga el build y el HMR, y deja sin optimizar los wrappers de formulario por su integración con React Hook Form. Estas reglas son compatibles con activarlo más adelante con el compilador nativo (`react({ compiler: true })`).

## Sesión y seguridad

- El access token viaja en una cookie `HttpOnly` que fija el BFF; el cliente nunca lo lee.
- `authStore` es un snapshot de cliente (`status: unknown | guest | authenticated`, usuario y roles) para decidir qué mostrar. La validación real ocurre en el BFF en cada acción protegida.
- El BFF renueva el token con la cookie de refresco del backend y el token anterior.
- La firma Ed25519 de acciones es una capa adicional opcional; se describe en [Seguridad y entorno](./seguridad-y-entorno.md).

## Server actions

Cada acción declara su contrato una sola vez en `shared/contracts/<feature>.contracts.ts`: nombre, schema Zod de entrada, tipo de respuesta y roles permitidos. A partir de ese contrato:

- el servidor implementa el handler con `publicAction` o `protectedAction`, que validan la entrada y normalizan los errores;
- el codegen genera el registro de acciones y el tipo `Actions`;
- el cliente llama la acción por nombre con `createServerAction('<feature>.<accion>')` y obtiene los tipos por inferencia.

Todas las acciones pasan por `POST /call/:actionName`.

## Features y codegen

El `manifest.tsx` de cada feature declara rutas, acceso, roles, entrada de navegación y panel de contexto. `bun run generate:codegen` (automático durante `bun run dev`) descubre:

- manifests en `src/features/**/manifest.tsx`,
- modales en `src/features/**/*.modal.tsx`,
- contratos en `shared/contracts/*.contracts.ts`,
- handlers en `server/actions/**/*.actions.ts`,

y genera los registros de `src/app/generated`, `shared/generated` y `server/generated`. Los archivos generados no se editan a mano.

### Nombres de archivo

Usar kebab-case. Los sufijos separados por punto identifican piezas que las herramientas buscan por nombre: `*.modal.tsx`, `*.actions.ts`, `*.contracts.ts` y `*.form.json`. `manifest.tsx` tiene un nombre fijo. Los servicios y schemas generados siguen las convenciones `*.service.ts` y `*.schema.ts`.

En los componentes, el guion forma parte del nombre descriptivo: `curso-table.tsx` corresponde a `CursoTable` y `roles-table.tsx`, a `AdminRolesTable`. No es obligatorio repetir el prefijo de la feature. El [Mapa de flujo](./mapa-de-flujo.md#convenciones) reconoce las tablas y los formularios por `components/*-table.tsx` y `components/*-form.tsx`. Así, `curso-form.tsx` es el componente, `curso-form.modal.tsx` es su modal y `curso-form.schema.ts`, su schema.

## Herramientas de desarrollo

`src/dev` contiene herramientas que solo existen con `bun run dev`: el [Editor de formularios](./editor-de-formularios.md) y el [Generador de features](./generador-de-features.md). Sus rutas se agregan en `src/app/router/app-manifests.ts` mediante [compilación condicional](./compilacion-condicional.md) y sus endpoints viven en un plugin de Vite con `apply: 'serve'`, por lo que no llegan al bundle ni al BFF.

### Accesos al código

Con `bun run dev`, el menú de usuario incluye la sección **Desarrollo**. **Accesos al código** muestra u oculta, en cada navegador, un acceso que abre en el editor el archivo de cada tabla (`DataTable`), de cada formulario (`AppForm`) y de cada modal (`defineFeatureModal`): el de las tablas y formularios aparece en su esquina superior derecha, y el de los modales, en la inferior izquierda. **Abrir la página en el editor** abre el archivo de la página actual. Un formulario generado con el [Editor de formularios](./editor-de-formularios.md) cuyo spec es válido muestra además un acceso que lo abre en el editor en otra pestaña (`/__dev/formularios?editar=<feature>/<nombre>`); al generar, la pestaña de la aplicación se actualiza sola.

- El archivo de una tabla o un formulario es el del componente que la renderiza, leído de la pila de componentes de React (`captureOwnerStack`); el de un modal, el que llama a `defineFeatureModal`, y el de una página, el del `import()` de su `lazyRouteComponent` (`src/shared/lib/dev-source.ts`).
- El archivo se abre con el endpoint `/__open-in-editor` de Vite.
- En el build de producción la sección **Desarrollo** y los accesos no existen. `useOwnerSource` y `DevSourceButton` usan [compilación condicional](./compilacion-condicional.md) (`DEV`), así que tampoco queda el hook que lee si están activos; el resto queda detrás de `import.meta.env.DEV`.

### Datos guardados de formularios

Con los accesos al código visibles, cada formulario (`AppForm`) muestra junto a ellos el botón **Datos guardados del formulario**, para no llenar a mano el mismo formulario en cada prueba:

- **Guardar** almacena los valores actuales con un nombre (por defecto «Datos 1», «Datos 2»…); guardar con un nombre existente reemplaza esos datos.
- Elegir un nombre de la lista aplica sus valores al formulario abierto, nuevo o de edición, y lo valida: un valor que no cumple su regla, por ejemplo después de un cambio en el schema, muestra su error. El ícono de papelera elimina los datos.
- Los datos se guardan en el `localStorage` del navegador, separados por el archivo del componente del formulario (`src/shared/lib/dev-form-data.ts`). Las fechas y horas de `@internationalized/date` se conservan; los archivos no se guardan y el campo mantiene su valor al aplicar.
- Los valores se guardan tal como están escritos, contraseñas incluidas: usar solo datos de prueba.
- Un autocompletado con búsqueda en el servidor recibe el identificador guardado, pero no muestra su etiqueta hasta elegir una opción en la búsqueda.
- El menú se renderiza dentro del bloque condicional de `DevSourceButton`, por lo que no llega al build de producción.

## Carga inicial

- `main.tsx` inicia la verificación de sesión antes del primer render.
- Las páginas y los shells se declaran con `lazyRouteComponent`, y el router convierte sus rutas en rutas `lazy` de React Router. Al arrancar, descarga en paralelo los chunks del shell y de la página de la URL inicial, sin esperar a que termine la verificación, y muestra `LoadingScreen` (`hydrateFallbackElement`) hasta tenerlos.
- El HTML precarga con `modulepreload` todos los chunks que importa el entry, de modo que se descargan en paralelo con él. React y React DOM (`vendor-react`) y React Router (`vendor-router`) van en chunks propios, que no cambian entre versiones de la aplicación y se reutilizan desde la caché; el resto lo reparte Rolldown según el uso de cada ruta (`build.rolldownOptions` en `vite.config.ts`).
- En producción, el BFF sirve `/assets/*` con `Cache-Control: public, max-age=31536000, immutable` (los nombres llevan hash) y el HTML y el service worker con `no-cache`.

## Service worker

- En producción, el service worker (`vite-plugin-pwa`) guarda el `index.html` y los archivos del build para abrir la aplicación sin esperar a la red e incluso sin conexión. No guarda respuestas del API ni de las server actions, así que los datos siempre vienen del backend.
- Al desplegar una versión nueva, la pestaña abierta sigue con la anterior y muestra el aviso «Hay una versión nueva de la aplicación». La nueva se activa al pulsar **Actualizar** o al cerrar todas las pestañas de la aplicación (`src/app/pwa-updates.ts`). La recarga no es automática para no perder lo que se está editando.
- `PWA_ENABLED=false` al ejecutar `bun run build` publica un service worker que se desinstala y borra su caché en los navegadores que ya lo tenían; desde entonces cada carga va a la red.

## Navegación

- Al pasar a una pantalla que todavía no se descargó, React Router mantiene la pantalla actual hasta tener el chunk de la nueva, y la barra de progreso superior (`NavigationProgressBar`) sigue `useNavigation().state`.
- Una pantalla ya descargada se muestra sin esperar. Cambiar la query o los parámetros de la misma pantalla tampoco espera ni muestra la barra.
- La barra también cubre los `loader` de una ruta, si se agregan.

## Archivos

Los formularios envían archivos dentro del JSON de la acción, codificados en base64. El modo cubre cargas pequeñas y medianas; para archivos grandes se requiere un endpoint `multipart/form-data` dedicado.
