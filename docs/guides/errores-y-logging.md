# Errores y Logging en ADAS 3

ADAS 3 incluye una capa base para capturar errores de UI y registrar eventos importantes tanto en cliente como en servidor.

## Error boundaries

El framework monta boundaries en tres niveles:

- aplicación global
- rutas
- modales

El componente compartido es:

```tsx
import { AppErrorBoundary } from '@/shared/ui/error/app-error-boundary'
```

Regla:

- no importar `react-error-boundary` directamente en features
- usar `AppErrorBoundary` o, si es una ruta, permitir que el router use `RouteErrorPage`

Los tres niveles muestran `ErrorFallbackView`, con uno de estos layouts:

| Layout | Uso |
|---|---|
| `section` | Error de una pantalla dentro de un shell: se muestra en el área de contenido y se conservan el sidebar y la cabecera. El router lo asigna a cada ruta de un shell. |
| `page` (por defecto) | Fallo del shell, de la raíz o de la aplicación: ocupa la pantalla completa. |
| `inline` | Error dentro de un modal, que conserva su botón de cierre. |

- Las acciones son `Reintentar` (si el boundary puede reiniciarse), `Recargar` y `Volver al inicio` (salvo en modales). El detalle técnico muestra el mensaje con un botón para copiarlo; la traza solo aparece en desarrollo.
- Los fallos al descargar un módulo cargado bajo demanda (`Failed to fetch dynamically imported module` y equivalentes) se presentan como un problema de carga con `Recargar` como acción principal: suelen deberse a una versión nueva publicada o a una conexión perdida.

## Página no encontrada y acceso denegado

`src/app/router/status-pages.tsx` define las dos pantallas, que se muestran dentro del workspace con su navegación:

- **404** (`NotFoundPage`): ruta comodín del workspace protegido. Ofrece volver al inicio y abrir la búsqueda. Sin sesión, el guard redirige al login antes de mostrarla.
- **403** (`ForbiddenPage`): `ProtectedRoute` la muestra cuando la sesión no cumple la regla de acceso de la ruta (`allowedRoles` y `permissions`). Oculta el encabezado de la ruta e indica el rol actual. Con `VITE_SKIP_AUTH=true` no se comprueba el acceso.

Las vistas de error, 404 y 403 comparten `StatusView` (`src/shared/ui/error/status-view.tsx`): icono con tono (`neutral`, `warning` o `danger`), código opcional, título, descripción y acciones. `StatusSection` la centra en el área de contenido del shell.

## Logger cliente

El logger compartido vive en:

```tsx
import { createLogger, logger } from '@/shared/lib/logger'
```

Uso recomendado:

```tsx
const logger = createLogger('dashboard')

logger.info('Dashboard loaded')
logger.warn('Missing optional data', { section: 'overview' })
logger.error(error, { action: 'loadRoles' })
```

Qué hace:

- escribe en consola según el nivel configurado
- añade contexto de ruta, usuario y rol cuando existe
- sincroniza con la action `core.log` si está habilitado
- agrupa hasta 25 eventos diferentes por petición
- acumula eventos repetidos durante una ventana de un segundo e informa sus ocurrencias
- limita la cola cliente a 100 eventos diferentes y descarta el exceso sin reintentos recursivos

Variables útiles:

- `VITE_ENABLE_CLIENT_CONSOLE`
- `VITE_ENABLE_CLIENT_LOG_SYNC`
- `VITE_CLIENT_CONSOLE_LOG_LEVEL`
- `VITE_CLIENT_LOG_SYNC_LEVEL`

## Logger servidor

El servidor usa `pino` en:

- `server/utils/logger.ts`
- `server/middleware/logger.middleware.ts`

Hay niveles para:

- `request`
- `response-error`
- `trace`, `debug`, `info`, `warn`, `error`, `fatal`

Registro de peticiones por entorno:

| Entorno | Peticiones al BFF | Llamadas del BFF al backend |
| --- | --- | --- |
| Desarrollo | `MÉTODO ruta`, con el estado en rojo si es 400 o mayor | `MÉTODO ruta · clave:valor, ...` con la query enviada en gris (`logBackendRequest`) |
| Producción | JSON con `method`, `path`, `status`, `durationMs` y `requestId` | No se registran: la query puede llevar datos personales |

En desarrollo, los UUID se resaltan en amarillo y `undefined`, `null`, `[object Object]` o `//` en rojo, que suelen indicar un parámetro mal armado (por ejemplo, `GET /users/undefined`).

Las excepciones inesperadas de `publicAction` y `protectedAction` se registran con el nombre de la acción y el `requestId`, sin incluir entradas, cookies ni tokens; en producción la respuesta usa un mensaje genérico. Los errores de validación y de negocio se devuelven como errores esperados y no se registran como excepciones. Las peticiones del BFF al backend tienen un límite de 10 segundos. La verificación, renovación y limpieza de sesión tienen un límite de 30 segundos, incluida la espera por el bloqueo de renovación; un timeout al renovar se trata como fallo temporal. Las escrituras no se reintentan automáticamente.

## Regla práctica

- usar `logger` para eventos relevantes
- evitar logs de ruido
- configurar en el gateway los límites aplicables a `core.log` (ver [Seguridad y entorno](./seguridad-y-entorno.md#límite-de-peticiones))
- usar `error boundary` para fallos de render
- usar `logger.error(...)` para fallos recuperables o diagnósticos
