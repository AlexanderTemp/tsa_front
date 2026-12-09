# Seguridad y Entorno

## Sesión y Autorización

El estado de autenticación del cliente es una representación de UI y no constituye una frontera de seguridad.

El servidor aplica las siguientes verificaciones:

- las acciones de login (`auth.login`, `auth.changeRole`, `auth.loginCiudadania`) fijan la cookie HTTP-only con el access token desde el servidor y guardan el refresh token en otra cookie HTTP-only (`COOKIE_REFRESH_TOKEN`, `adas-3-refresh` por defecto). El access token nunca llega a JavaScript: el cliente solo recibe `sessionExpiresAt` para programar la renovación.
- `/api/auth/verify` obtiene el perfil confirmado por el backend y lo entrega al cliente sin exponer la cookie.
- `/api/users/:id/photo` y `/api/users/:id/cover` sirven la foto y la portada del perfil: el BFF las pide al backend con el access token de la cookie (el navegador no puede enviarlo) y el backend decide el acceso (la propia o cualquiera con `users:read`). `UserAvatar` (`src/shared/ui/user-avatar.tsx`) muestra la foto o, si no hay, las iniciales; `ProfileCover` (`src/shared/ui/profile-cover.tsx`), la portada o un fondo del tema. Se suben con las server actions `account.setPhoto` y `account.setCover`, que validan localmente tipo (JPEG, PNG o WebP), tamaño (5 MB) y firma del archivo. Esta validación del BFF no analiza amenazas: NBase realiza el análisis antivirus antes de procesar o guardar el archivo.
- `/api/auth/refresh-token` renueva el access token con la cookie de refresh. Al iniciar la app, si la sesión expiró pero el refresh sigue vigente, el cliente la renueva antes de mostrar el login. Como el cliente no lee las cookies HttpOnly, `/api/auth/verify` indica con `canRefresh` si existe la cookie de refresco; sin ella (un visitante sin sesión) no se intenta la renovación. El BFF devuelve el usuario confirmado y la expiración (`user` y `newExp`), sin enviar tokens al cliente. Si el backend rechaza el refresh token (`4xx`), el BFF borra las cookies y responde `401` o `403`; ante un fallo transitorio (red, `5xx`, `408` o `429`) responde `503`, conserva las cookies y el cliente reintenta cada 30 segundos. Login, cambio de rol, cambio de contraseña, logout y refresh usan el mismo Web Lock entre pestañas. Si Web Locks no está disponible, la cola local solo serializa operaciones dentro de la pestaña actual.
- `auth.logout` es una acción pública: con el access token vencido revoca igualmente el refresh token en el backend y borra las cookies.
- cada `protectedAction` vuelve a validar la sesión contra el backend y falla de forma cerrada si no puede confirmar la identidad.
- la regla de acceso del contrato (`allowedRoles` y `permissions`) se comprueba en el servidor antes de ejecutar el handler. El cliente aplica la misma regla para mostrar rutas, menú y búsqueda (ver [Roles y permisos](#roles-y-permisos)).

Cuando una acción responde `401`, el cliente confirma la sesión con `/api/auth/verify` y, si no es válida y hay cookie de refresh, intenta renovarla. Solo una sesión inválida confirmada cierra la sesión local: borra las cookies, pasa a invitado y descarta la caché de SWR. Un fallo de red o una respuesta no válida del BFF conserva un estado recuperable y programa un reintento; no se trata como cierre de sesión ni se muestra el login por ese fallo. Así, un `401` propio de una acción (por ejemplo, una contraseña actual incorrecta) no cierra la sesión.

Al iniciar, si `/api/auth/verify` o la renovación no están disponibles, la aplicación conserva un estado recuperable y reintenta; no interpreta la indisponibilidad como una sesión rechazada. Los cambios de sesión entre pestañas se notifican mediante un evento de `storage` que solo contiene una señal aleatoria y temporal, sin datos de autenticación. La pestaña receptora vuelve a consultar el BFF y adopta el estado confirmado. Cuando cambia la identidad, el rol activo o los permisos, el cliente adopta el usuario recibido y revalida la caché de SWR.

### Cookies y CSRF

Las cookies de sesión son `HttpOnly`, `SameSite=Lax` y, en producción, `Secure`. Sin `COOKIE_DOMAIN` son host-only: solo viajan al host del BFF. Configurar `COOKIE_DOMAIN` únicamente cuando otros subdominios necesiten la sesión, ya que todos ellos la recibirán.

`SameSite=Lax` no protege frente a subdominios del mismo sitio ni a formularios `text/plain`. Por eso el BFF rechaza con `403` las peticiones de escritura a `/call/*` y `/api/*` que:

- no tengan `Content-Type: application/json`, lo que obliga al navegador a un preflight CORS que el BFF no autoriza;
- traigan `Sec-Fetch-Site` distinto de `same-origin`.

Los clientes que llamen al BFF fuera del navegador deben enviar `Content-Type: application/json`.

### Roles y permisos

Las rutas de los manifests y los contratos de las server actions protegidas declaran quién puede usarlos con una regla de acceso (`AccessRule`, en `shared/core/access.ts`):

| Campo | Se cumple cuando |
| --- | --- |
| `permissions` | El rol activo tiene **todos** los permisos indicados. |
| `allowedRoles` | El rol activo está en la lista. |

Un campo omitido no restringe, y si se declaran ambos deben cumplirse los dos. Si el rol elegido no tiene el permiso, nadie cumple la regla y la action responde `403`; como los permisos de cada rol se asignan en la administración, esa combinación no se puede detectar al generar el código. Una ruta hereda la regla de los `defaults` de su feature o de su ruta padre si no declara la propia.

Preferir `permissions`: son los mismos que valida el backend, por lo que un rol nuevo creado en la administración obtiene acceso sin cambiar el frontend. `allowedRoles` queda para reglas que dependen del rol en sí.

```ts
defineProtectedActionContract({
  name: 'reports.export',
  inputSchema: exportReportSchema,
  permissions: ['audit:read'],
})
```

- Los permisos se escriben con el tipo `NbasePermission` (`shared/generated/nbase-permissions.ts`), que `bun run generate:nbase-api` genera desde el contrato del backend: un permiso inexistente o eliminado del backend falla en `tsc`.
- Una pantalla que unos roles consultan y otros modifican separa los permisos por capa: la ruta y la action de carga exigen el permiso de consulta (`x:read`), y las actions que modifican, el de gestión (`x:manage`). Dentro de la pantalla, `useCanAccess({ permissions: ['x:manage'] })` (`src/shared/lib/access-control.ts`) oculta **Agregar** y el menú de cada fila. Ocultarlos es solo presentación: la protección la dan el contrato de la action y el backend. `generate:crud` arma esta separación con `--permissions` y `--manage-permissions`.
- Los identificadores de rol se mantienen en `shared/core/roles.ts`, que lista los roles de sistema que la migración de NBase crea en todos los ambientes (`ADMINISTRADOR` y `USUARIO`): los contratos, rutas y datos locales referencian `appRoles` en lugar de repetir los códigos del backend. Los roles creados desde la administración no se agregan: su acceso se controla con permisos. Las opciones `--roles` de los generadores reciben esas claves semánticas, por ejemplo `--roles administrator`, y `--permissions` recibe permisos del catálogo, por ejemplo `--permissions users:read`; el generador visual y el editor de formularios ofrecen los mismos campos.

Los errores de acciones usan códigos HTTP coherentes: `400` para datos u operaciones inválidas, `401` para sesión inválida, `403` para un rol o permisos insuficientes, `503` cuando no se puede verificar identidad y `500` para errores inesperados.

Las subidas de perfil tienen un límite de 25 segundos en el BFF; la espera del análisis de ClamAV en NBase tiene un plazo total de 15 segundos. El cliente espera hasta 40 segundos para cubrir también la verificación previa de sesión, de hasta 10 segundos. Las demás acciones conservan el límite de 30 segundos. Si se ajusta alguno de estos plazos, mantenerlos coordinados para recibir el resultado completo de la operación.

### Backend NBase

Repositorio: [adas-nbase](https://gitlab.agetic.gob.bo/agetic/agcs/automatizacion/proyectos-agcs/bases/refactor/adas-nbase).

El BFF se integra con el backend NBase, configurado con `BACKEND_BASE_URL` (por ejemplo, `http://localhost:7320/api/v1`). `server/utils/nbase-backend.ts` resuelve la sesión y `server/utils/nbase-client.ts` las peticiones autenticadas de las features (ver [Contrato con el backend NBase](./contrato-backend.md)).

- La sesión del cliente (`SessionUser`) es la respuesta de `GET /auth/me`: datos del usuario, sus roles, el rol activo y los permisos de ese rol.
- El login local usa el correo electrónico.
- Ciudadanía Digital: el BFF obtiene del backend la URL de autorización y la cookie de transacción (state, nonce, PKCE) y la reemite como cookie del frontend; en el callback la reenvía al backend. Funciona aunque frontend y backend estén en hosts distintos.
- El logout de una sesión de Ciudadanía Digital redirige a la URL de cierre de sesión del proveedor, y el código de autorización se canjea una sola vez aunque la página de callback se monte dos veces (un segundo canje hace que el proveedor revoque los tokens ya emitidos).
- Ciudadanía Digital debe tener registrado como redirect URI la página del frontend (`<url-frontend>/ciudadania-autorizar`), configurada en `OIDC_REDIRECT_URI` del backend. Si el proveedor responde con un error (por ejemplo, la persona cancela), la página muestra un mensaje fijo según el código y registra `error_description` en el log.
- Cambiar la contraseña revoca todas las sesiones en el backend. El BFF abre de inmediato una sesión nueva con la nueva contraseña y el mismo rol activo; si no lo logra, borra las cookies y pide ingresar de nuevo.
- `SessionUser.hasPassword` es falso en cuentas que solo ingresan con Ciudadanía Digital: la pantalla de seguridad no ofrece el cambio de contraseña.
- El formulario de cambio de contraseña se genera con el [Editor de formularios](./editor-de-formularios.md) desde `src/features/settings/forms/change-password.form.json`. Su schema (`shared/schemas/settings/change-password-form.schema.ts`) valida también la action `auth.recoverPassword` en el BFF, así que las reglas de la contraseña se cambian en el spec.

### Cache de sesión

Para no consultar el perfil en el backend en cada acción, las sesiones confirmadas se cachean en memoria durante `SESSION_CACHE_TTL_MS` (30 s por defecto, nunca más allá del `exp` del token). Las verificaciones simultáneas del mismo token comparten una sola petición. Los rechazos y errores del backend no se cachean.

El cache se descarta en logout, cambio de rol y refresh del token. Un cambio de roles o un bloqueo hecho directamente en el backend tarda como máximo `SESSION_CACHE_TTL_MS` en reflejarse. `SESSION_CACHE_TTL_MS=0` lo desactiva.

### Despliegue detrás de un gateway

La cadena esperada es `cliente → Kong → Ingress → BFF → NBase`. En cada llamada al backend, el BFF envía:

| Cabecera | Valor |
| --- | --- |
| `X-Forwarded-For` | La cadena recibida más la IP del par de la conexión (el Ingress). |
| `User-Agent` | El del navegador. |
| `x-request-id` | El recibido del gateway, o uno nuevo si no llega o no es un identificador válido (letras, dígitos, `.`, `:`, `_`, `-`; hasta 128 caracteres). También aparece en el log de peticiones del BFF. |

El BFF no decide cuál es la IP del cliente: NBase la resuelve con `TRUST_PROXY`, que debe listar las subredes internas de Kong, el Ingress y el BFF (ver el README de NBase, "Detrás de un gateway o BFF"). Para que la IP real llegue, el Ingress debe conservar el `X-Forwarded-For` de Kong, y Kong debe enviar su identificador de correlación como `X-Request-ID` (plugin `correlation-id`, `header_name: X-Request-ID`).

NBase cuenta su rate limit por usuario, por sesión o por correo, y usa la IP solo para peticiones anónimas sin otra identidad. Así, los usuarios que comparten IP (NAT de una institución) no se bloquean entre sí.

### Límite de peticiones

Los límites de peticiones por IP se configuran en el gateway de entrada (Kong u otro). La aplicación no implementa un limitador propio: un conteo en memoria no se comparte entre réplicas. Con usuarios detrás de un NAT, los límites por IP de Kong deben dimensionarse para el tráfico de toda la institución.

Configurar límites en el gateway al menos para:

| Ruta | Motivo |
| --- | --- |
| `POST /call/auth.login` | Intentos de contraseña por fuerza bruta. |
| `POST /call/core.log` | Acción pública que escribe en los logs del servidor. |
| `POST /call/<acción-pública>` | Cualquier otra acción definida con `definePublicActionContract`. |
| `POST /api/auth/refresh-token` | Renovación de sesión sin autenticación previa. |

## Firma de Acciones

La firma Ed25519 es una capa adicional contra llamadas accidentales o automatización básica. La clave del cliente forma parte del bundle y no debe tratarse como un secreto.

El contenido firmado es `timestamp`, nombre de la acción y body (`shared/core/action-signature.ts`), así que una firma no sirve para otra acción. El servidor verifica ese mismo payload, rechaza firmas fuera de `SIGN_WINDOW_MS` y firmas ya usadas dentro de esa ventana; el registro de firmas usadas es por instancia. El cliente firma cada intento por separado. Se prefiere WebCrypto nativo cuando el navegador admite Ed25519; en desarrollo, si no está disponible, se usa `@noble/curves` mediante importación dinámica. El fallback solo se incluye en ejecución de desarrollo y admite la clave PKCS#8 producida por `bun run generate:key`.

La firma es obligatoria fuera de `localhost`, los subdominios `.localhost` y las direcciones loopback (`127.*` y `::1`). `VITE_SIGN_ACTION=true` también la exige en esos hosts locales; `false` conserva la política automática para hosts remotos. WebCrypto requiere un contexto seguro para firmar; en desarrollo, el fallback permite firmar al acceder por HTTP/IP. Sin firma, el BFF responde `401`.

En loopback, la firma está desactivada por defecto. En hosts remotos se exige automáticamente:

```env
VITE_SIGN_ACTION=false
```

Generar un par de claves antes de exponer el host remoto:

```bash
bun run generate:key
```

Configurar `VITE_ACTION_KID`, `VITE_ACTION_SIGNING_KEY`, `SIGN_KID_CURRENT` y `SIGN_PUB_CURRENT` con los valores correspondientes. `SIGN_KID_PREV` y `SIGN_PUB_PREV` permiten una rotación temporal.

Para desarrollo desde otro dispositivo, configurar `CLIENT_HOST=0.0.0.0` y abrir `http://<ip>:7310`; `CLIENT_PORT` y `SERVER_PORT` determinan los puertos de Vite y el BFF (predeterminados `7310` y `7311`). Generar y configurar las claves con `bun run generate:key`; la firma es obligatoria para hosts remotos y `VITE_SIGN_ACTION=true` puede forzarla también en loopback. HTTP no cifra el tráfico y debe usarse únicamente con datos de prueba en una red local. Consultar [Workflow diario](./workflow.md#comandos-base).

En producción, usar HTTPS en el proxy que termina TLS frente al BFF. Las cookies seguras y la CSP del BFF se mantienen activas. No se incluye el fallback de desarrollo en el bundle de producción. En despliegues detrás de un reverse proxy externo, conservar el `Host` original. Configurar `VITE_SIGN_ACTION=true` cuando se deba exigir firma incluso si el host que recibe el BFF es interno. La autenticación y autorización siguen correspondiendo al BFF y al backend.

## Política de Seguridad de Contenido

En producción el BFF envía una CSP (`server.ts`). `script-src` admite solo los archivos del propio origen y los scripts inline de `index.html`, que se autorizan con su hash SHA-256 calculado al iniciar el servidor (`server/utils/csp.ts`). Cualquier script inline nuevo en `index.html` queda autorizado sin configuración adicional; en cambio, `eval` y `new Function` están bloqueados. `frame-src` admite además `blob:` para mostrar en un iframe los PDF que genera la aplicación, como la vista previa del editor de plantillas de documentos.

Por esa restricción, Zod se ejecuta sin compilación JIT: `index.html` define `globalThis.__zod_globalConfig = { jitless: true }` antes de cargar la aplicación. Zod lee esa configuración al definir cada schema; sin ella, prueba `new Function` y el navegador registra una violación de CSP aunque Zod capture el error.

## Dependencias transitivas

Las resoluciones de `overrides` en `package.json` permiten aplicar correcciones a dependencias transitivas:

- `glob`: corregir la cancelación de operaciones y resolver la dependencia transitiva `minimatch` ([GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4)).
- `serialize-javascript`: evitar XSS mediante el escape de valores serializados ([GHSA-m5mm-p8h7-m29v](https://github.com/advisories/GHSA-m5mm-p8h7-m29v)).
- `@vercel/cli-config`: utilizar una versión corregida de Zod en la cadena de dependencias de `@vercel/oidc` ([GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)).

Al actualizar los paquetes padre, revisar si estas resoluciones siguen siendo necesarias y compatibles con sus versiones transitivas.

## Variables del Cliente

`.env.example` es la única fuente editable de variables públicas. `bun run generate:env-client` extrae sus claves `VITE_*` y produce los siguientes artefactos:

- `.env.frontend`, utilizado por `@import-meta-env/unplugin` como contrato de runtime.
- `src/generated/client-environment.generated.d.ts`, utilizado por TypeScript para validar `import.meta.env`.

Los artefactos generados no deben editarse manualmente. El modo estricto de Vite rechaza referencias a variables que no estén declaradas en `.env.example`.

Variables principales:

- `VITE_APP_NAME`, `VITE_APP_VERSION`, `VITE_APP_DESCRIPTION`
- `VITE_SKIP_AUTH`, `VITE_USE_LOCAL_AUTH`
- `VITE_ENABLE_CLIENT_CONSOLE`, `VITE_ENABLE_CLIENT_LOG_SYNC`
- `VITE_CLIENT_CONSOLE_LOG_LEVEL`, `VITE_CLIENT_LOG_SYNC_LEVEL`
- `VITE_SEARCH_MAX_RESULTS`
- `VITE_SUPPORT_EMAIL`, `VITE_SUPPORT_SCHEDULE`: correo y horario de soporte de la pantalla de ayuda. Sin correo, la pantalla no muestra el contacto.
- `VITE_SIGN_ACTION`, `VITE_ACTION_KID`, `VITE_ACTION_SIGNING_KEY`

`VITE_SKIP_AUTH=true` solo omite el flujo visual de login para desarrollo. No crea una sesión válida en el servidor ni permite ejecutar acciones protegidas sin un token confirmado por el backend. `bun run set-env`, que fija las variables del build de producción, termina con error si recibe `VITE_SKIP_AUTH=true`.

## Configuración Inicial

Crear el entorno local a partir del ejemplo:

```bash
cp .env.example .env
bun run generate:env-client
```

No almacenar claves reales ni tokens en `.env.example`.
