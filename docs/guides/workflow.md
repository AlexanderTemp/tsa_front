# Workflow diario

Esta guía describe los comandos y convenciones de trabajo del proyecto ADAS 3.

## Comandos base

Desarrollo completo:

```bash
bun run dev
```

El cliente escucha en `localhost` por defecto. Para probarlo desde otro dispositivo de la red local, enlazar Vite a todas las interfaces mediante `.env`:

```env
CLIENT_HOST=0.0.0.0
```

Con `CLIENT_HOST=0.0.0.0`, abrir `http://<ip>:7310`. Las solicitudes remotas requieren firma Ed25519 automáticamente; generar y configurar las claves con `bun run generate:key`. `VITE_SIGN_ACTION=true` también permite exigir firma en loopback. La firma no cifra el tráfico: HTTP debe limitarse a datos de prueba durante el desarrollo en una red local.

Para enlazar Vite a la red desde la consola, ejecutar `bun run dev:client -- --host`.

Vite se conecta al BFF Hono mediante HTTP en `localhost:7311` y reenvía las llamadas de API y `/call` mediante el proxy.

Los valores `CLIENT_HOST`, `CLIENT_PORT` y `SERVER_PORT` configuran el host y los puertos de Vite y Hono. `BACKEND_BASE_URL` define la dirección de NBase, cuyo puerto local predeterminado es `7320`. Tras modificar estas variables en `.env`, reiniciar los procesos afectados. En producción, HTTPS termina en el proxy que recibe las conexiones antes del BFF.

Comprobaciones locales:

```bash
bun run lint
bun run test:quick
```

El hook `pre-push` ejecuta `bun run check:types` y `bun run test:quick`. La suite rápida omite los casos marcados como `[full-only]`; la suite completa los incluye. El CI de la base ejecuta `bun run lint`, `bun run test` y `bun run build`. En sistemas derivados, ejecutar `test:quick` junto con las pruebas propias del sistema y usar la suite completa cuando se modifique código compartido o herramientas de la base.

Build completo:

```bash
bun run build
```

Pruebas end-to-end del flujo de sesión (requieren el backend local y un usuario válido):

```bash
E2E_EMAIL=<correo> E2E_PASSWORD=<contraseña> bun run test:e2e
```

Eliminar las pantallas de ejemplo al iniciar un proyecto:

```bash
bun run demo:remove
```

## Variables útiles de desarrollo

Omitir login localmente:

```env
VITE_SKIP_AUTH=true
```

Este modo inicializa un usuario local simulado y permite entrar a las rutas protegidas sin pasar por login. Está pensado para desarrollo de UI/framework. Las `server actions` protegidas que llamen al backend pueden seguir requiriendo un token real si el backend valida autorización.

Otros comandos útiles:

```bash
bun run generate:feature -- --name reportes
bun run generate:page -- --feature reportes --name historial
bun run generate:action -- --feature reportes --name load-summary
bun run generate:form -- --feature reportes --name filtro --with-action
bun run generate:modal -- --feature reportes --name confirmar-envio
bun run generate:table -- --feature reportes --name auditoria
bun run generate:crud -- --feature reportes --name parametro --endpoint /parameters --with-page
bun run generate:resource -- --feature reportes --name resumen --title "Resumen"
```

Durante el desarrollo, `/settings/help` incluye preguntas frecuentes sobre configuración, generadores, validación e instalación del editor de documentos. Este grupo de ayuda se excluye del build de producción.

## Dónde va cada cosa

### `src/features/<feature>`

Aquí vive el código funcional de una feature:

- páginas
- componentes
- modales
- helpers cliente de la feature
- `manifest.tsx`

### `server/actions/<feature>`

Aquí van las `server actions` reales.

### `shared/`

Aquí van las piezas compartidas entre cliente y servidor:

- contratos
- schemas
- tipos
- endpoints

Regla importante:

- dentro de `shared/` se usan imports relativos
- `shared/` no debe importar nada de `src/` ni de `server/`

### `src/shared/`

Aquí vive la capa cliente compartida:

- wrappers de UI
- stores globales
- hooks cliente
- utilidades cliente

## Flujo recomendado al añadir una feature

La forma más directa es el [Generador de features](./generador-de-features.md) (`/__dev/features` con `bun run dev`): muestra el diff de cada archivo antes de escribirlo. Para un listado con alta, edición y borrado, un bloque **CRUD** reemplaza los pasos 2 a 5.

Por consola:

1. Crear la feature:

```bash
bun run generate:feature -- --name reports --title "Reports"
```

2. Si necesita actions:

```bash
bun run generate:action -- --feature reports --name load-summary
```

Para restringir la action en el servidor:

```bash
bun run generate:action -- --feature reports --name load-summary --roles administrator
```

Para una operación pequeña que no requiera el generador, declarar manualmente el contrato compartido, el handler del BFF y el cliente. Consultar [Server actions manuales](./server-actions.md).

3. Si necesita formulario:

```bash
bun run generate:form -- --feature reports --name report-filter --with-action
```

4. Si necesita tabla:

```bash
bun run generate:table -- --feature reports --name reports-list
```

5. Si necesita modal:

```bash
bun run generate:modal -- --feature reports --name report-details
```

6. Validar:

```bash
bun run lint
bun run test:quick
```

Para un recurso del contrato de NBase con listado paginado, se puede reemplazar la secuencia action, formulario, tabla y modal por:

```bash
bun run generate:crud -- --feature reports --name parametro --endpoint /parameters
```

## Reglas operativas del framework

### Formularios

- usar `AppForm`
- usar wrappers `Form*`
- no usar `react-hook-form` directo fuera de `src/shared/ui/form`
- no usar primitivas base de HeroUI para forms fuera de la capa compartida

### Tablas

- usar `useDataTable` + `DataTable`, con las columnas declaradas en línea (ver [Tablas](./tablas.md))
- usar los tipos de columna `'date'`, `'status'` y `'actions'` en lugar de dar formato a mano
- si hay fetch remoto, hacerlo vía `server action`

### Modales

- existe un solo shell global en `ModalHost`
- cada `.modal.tsx` define solo `title`, `description`, `body` y opcionalmente `footer`
- no construir `Modal.Dialog`, `Modal.Header`, `Modal.Body` ni `Modal.Footer` dentro de features

### Toasts

- usar `appToast`
- no importar `toast` o `Toast` directo fuera de `src/shared/ui/toast`

### Iconos

- usar `AppIcon`
- usar nombres del catálogo `appIcons`
- no importar Iconify directo fuera de `src/shared/ui/icon`

### Memoización

- no usar `useMemo`, `useCallback` ni `memo` salvo por un cálculo costoso o porque se necesita una identidad estable (ver [Arquitectura](./arquitectura.md#memoización))
- leer los stores con su selector y seleccionar solo lo que se usa

### Metadata

- declarar `title`, `description` y `noIndex` en el manifest de la ruta
- no montar `PageMetadata` dentro de las páginas; ya está en el layout raíz

## Fronteras entre cliente, servidor y shared

### Cliente `src/`

- puede importar `@/*`
- puede importar `@shared/*`
- no puede importar nada de `server/`

### Servidor `server/`

- puede importar `@server/*`
- puede importar `@shared/*`
- no puede importar nada de `src/`

### Compartido `shared/`

- no usa alias `@shared/*`
- no importa nada de `src/` ni de `server/`
- solo imports relativos o paquetes externos

## Comprobaciones antes de integrar cambios

Comprobaciones requeridas:

1. `bun run lint`
2. `bun run test` para cambios en la base, o `bun run test:quick` junto con las pruebas propias en un sistema derivado, según el alcance descrito en [Comandos base](#comandos-base)
3. `bun run build` cuando se modifiquen el runtime, el proceso de build, el codegen o las fronteras entre módulos

Checklist de arquitectura:

1. ¿La feature quedó autocontenida?
2. ¿La parte compartida realmente pertenece a `shared/`?
3. ¿Se usó el wrapper correcto en vez de la librería cruda?
4. ¿Se evitó meter estilo visual custom innecesario?
5. ¿Se respetó el flujo de generators si aplica?

## Guías relacionadas

- [Crear features](./crear-feature.md)
- [Formularios](./formularios.md)
- [Tablas](./tablas.md)
- [Toasts](./toasts.md)
- [Notificaciones](./notificaciones.md)
- [Errores y logging](./errores-y-logging.md)
- [Seguridad y entorno](./seguridad-y-entorno.md)
