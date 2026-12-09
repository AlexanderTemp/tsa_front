# Frontend ADAS 3

Base de frontend para aplicaciones operativas de ADAS, construida con `React + Vite + Hono + HeroUI v3` y enfocada en:

- `server actions`
- features autocontenidas
- ergonomía para desarrollo humano
- flujo claro para agentes AI
- guardrails de framework

Consultar la [guía de instalación](INSTALL.md) para preparar el entorno local.

## Repositorios oficiales

| Proyecto | Repositorio |
| --- | --- |
| Frontend ADAS 3 | [GitLab](https://gitlab.agetic.gob.bo/agetic/agcs/automatizacion/proyectos-agcs/bases/refactor/adas-3-frontend-base) |
| NBase | [GitLab](https://gitlab.agetic.gob.bo/agetic/agcs/automatizacion/proyectos-agcs/bases/refactor/adas-nbase) |
| NBase-Documents | [GitLab](https://gitlab.agetic.gob.bo/agetic/agcs/automatizacion/proyectos-agcs/bases/refactor/report-documents-backend) |
| Editor de documentos | [GitLab](https://gitlab.agetic.gob.bo/agetic/agcs/automatizacion/proyectos-agcs/bases/refactor/reports-documents-editor) |

## Stack

- `React 19`
- `Vite`
- `Hono`
- `HeroUI v3`
- `React Router`
- `Zod v4`
- `React Hook Form`
- `@xstate/store`
- `Biome`
- `Bun`

## Primeros pasos

Para compilar el BFF localmente, se requiere Node.js 22.18 o posterior de la serie 22, 24.11 o posterior de la serie 24, o 26.0 o posterior.

1. Instalar dependencias y crear el entorno local:

   ```bash
   bun install
   cp .env.example .env
   ```

   El frontend usa el backend [NBase](./docs/guides/seguridad-y-entorno.md#backend-nbase): configurar `BACKEND_BASE_URL` con su URL. Para trabajar en la interfaz sin backend, poner `VITE_SKIP_AUTH=true` en `.env`.

   En VS Code, instalar las extensiones recomendadas del proyecto (Biome y Tailwind CSS IntelliSense). `.vscode/settings.json` aplica el formato de Biome y ordena los imports al guardar, y `.vscode/snippets.code-snippets` define atajos para los patrones del proyecto (`component`, `store`, `useswr`, `rowaction`, `sectioncard`, `describe`, entre otros).

2. Levantar el entorno de desarrollo (cliente, BFF, codegen e íconos):

   ```bash
   bun run dev
   ```

   Los puertos locales predeterminados son:

   | Componente | Puerto | Uso |
   | --- | ---: | --- |
   | Cliente Vite | `7310` | Interfaz y herramientas de desarrollo. |
   | BFF Hono | `7311` | Server actions y API; recibe las llamadas del cliente mediante el proxy de Vite. |
   | Backend NBase | `7320` | Servicio backend configurado en `BACKEND_BASE_URL`. |
   | Documents | `7330` | Servicio de documentos del entorno local. |
   | Entorno del editor | `7340` | Frontend de pruebas de `reports-documents-editor`; utiliza un BFF auxiliar en `7341`. |

   En desarrollo se ejecutan dos procesos de aplicación: Vite en `7310` y el BFF en `7311`. En producción, el BFF puede servir el build del cliente desde el mismo puerto `7311`. `CLIENT_HOST`, `CLIENT_PORT`, `SERVER_PORT` y `BACKEND_BASE_URL` permiten configurar el cliente, el BFF y la dirección de NBase; después de modificar `.env`, reiniciar los procesos afectados. Para probar desde otro dispositivo de la red local, Vite usa HTTP y la firma Ed25519 se aplica automáticamente. Consultar [Workflow diario](./docs/guides/workflow.md#comandos-base) y [Seguridad y entorno](./docs/guides/seguridad-y-entorno.md#firma-de-acciones).

3. Crear una pantalla con el [Generador de features](./docs/guides/generador-de-features.md) en `http://localhost:7310/__dev/features`: elegir o crear la feature, agregar un bloque **CRUD**, revisar el diff de los archivos y generar. El equivalente por consola:

   ```bash
   bun run generate:feature -- --name catalogo
   bun run generate:crud -- --feature catalogo --name parametro --endpoint /parameters --with-page
   ```

   El CRUD administra un recurso del contrato del backend: las columnas, la validación de las filas y el formulario base salen del contrato. Para una action que llama a un endpoint, con la entrada y la respuesta tipadas por el contrato, elegirlo en el bloque **Action** o listarlos con `bun run generate:action -- --list-endpoints`.

4. Ajustar los campos del formulario en el [Editor de formularios](./docs/guides/editor-de-formularios.md) y regenerarlo. Se abre con **Editar** en la pestaña **Formularios** del [Catálogo de componentes](./docs/guides/catalogo-de-componentes.md) (`/__dev/componentes`).

5. Ejecutar las comprobaciones locales antes de integrar los cambios:

   ```bash
   bun run lint
   bun run test:quick
   ```

   `lint` aplica las reglas del framework. El hook `pre-push` ejecuta `check:types` y `test:quick`. El CI de la base ejecuta `lint`, la suite completa (`bun run test`) y el build. En sistemas derivados, ejecutar la suite rápida junto con las pruebas propias del sistema.

Lo generado usa los componentes base (`DataTable`, `AppForm`, `FormGrid`, `SectionCard`), así que se ve y se comporta igual que las pantallas de [administración](./docs/guides/administracion.md), que sirven de referencia.

## Comandos

| Comando | Uso |
| --- | --- |
| `bun run dev` | Entorno de desarrollo completo. |
| `bun run lint` | Biome y reglas del framework. |
| `bun run check:tailwind` | Opcional y recomendado tras modificar clases: forma canónica de Tailwind CSS 4. `--write` aplica los cambios. Ver [Componentes de página](./docs/guides/componentes-de-pagina.md#reglas-de-estilo). |
| `bun run format` | Aplica el formato de Biome. |
| `bun run test:quick` | Pruebas críticas de acceso, sesión, firma, BFF, formularios y archivos. |
| `bun run test` | Suite completa de pruebas unitarias y de componentes del repositorio. |
| `bun run check:types` | Verificación de tipos con `bun check -b`, que incluye TypeScript 7 y revisa los cuatro proyectos de `tsconfig.json`. Requiere Bun 1.4.3 o posterior. El paquete `typescript` se mantiene en la versión 6 para el editor y para los scripts de generación y `openapi-typescript`, que usan su API. |
| `bun run test:e2e` | Pruebas end-to-end (ver abajo). |
| `bun run build` | Build de producción del cliente y del BFF. |
| `bun run generate:nbase-api` / `check:nbase-contract` | Tipos del contrato del backend NBase y verificación de cambios incompatibles. Ver [Contrato con el backend](./docs/guides/contrato-backend.md). |
| `bun run demo:remove` | Elimina las pantallas de ejemplo al iniciar un proyecto. |
| `bun run generate:feature` / `generate:page` / `generate:crud` | Feature, página o CRUD completo. |
| `bun run generate:form` / `generate:table` / `generate:modal` / `generate:action` / `generate:resource` | Piezas sueltas dentro de una feature existente. |

Todos los generadores aceptan `--help` y `--dry-run`. Ver [Crear features](./docs/guides/crear-feature.md).

Los demás scripts de `package.json` (`generate:codegen`, `generate:icons`, `generate:env-client`, `dev:*`, `check:*`, `set-env`, `generate:key`) los ejecutan `dev`, `lint` y `build`, o se usan en despliegue; no hace falta llamarlos en el trabajo diario.

## Pruebas end-to-end

Las pruebas de `e2e/` recorren el flujo de sesión en un navegador real: inicio de sesión, credenciales inválidas, datos de la cuenta, renovación del token con la cookie de refresco y cierre de sesión. Requieren el backend local en ejecución y un usuario válido.

Instalar el navegador una vez:

```bash
bunx playwright install chromium
```

Ejecutar las pruebas:

```bash
E2E_EMAIL=<correo> E2E_PASSWORD=<contraseña> bun run test:e2e
```

Playwright levanta el BFF y el cliente en los puertos `5091` y `5191` (configurables con `E2E_SERVER_PORT` y `E2E_CLIENT_PORT`), con `VITE_SKIP_AUTH=false` sin modificar el `.env`.

## Estructura

```text
src/
  app/        # arranque, router, layouts, hosts globales
  dev/        # herramientas solo de desarrollo (editores de formularios y de features, contrato del backend)
  features/   # features autocontenidas
  shared/     # UI, stores, hooks y utilidades del cliente

server/       # acciones protegidas/públicas, servicios y utilidades de servidor
shared/       # contratos, schemas y tipos compartidos entre cliente y servidor
scripts/      # codegen, generators y checks de framework
tests/        # pruebas unitarias y de componentes
e2e/          # pruebas end-to-end con Playwright
docs/guides/  # documentación operativa
```

## Documentación recomendada

- [Arquitectura](./docs/guides/arquitectura.md)
- [Workflow diario](./docs/guides/workflow.md)
- [Guía para agentes AI](./docs/guides/agentes-ai.md)
- [Crear features](./docs/guides/crear-feature.md)
- [Seguridad y entorno](./docs/guides/seguridad-y-entorno.md)
- [Formularios](./docs/guides/formularios.md)
- [Editor de formularios](./docs/guides/editor-de-formularios.md)
- [Generador de features](./docs/guides/generador-de-features.md)
- [Componentes de página](./docs/guides/componentes-de-pagina.md)
- [Tablas](./docs/guides/tablas.md)
- [Bandeja (Inbox)](./docs/guides/bandeja.md)
- [Administración](./docs/guides/administracion.md)
- [Perfil](./docs/guides/perfil.md)
- [Editor opcional de documentos](./docs/guides/editor-de-documentos-opcional.md)
- [Contrato con el backend NBase](./docs/guides/contrato-backend.md)
- [Server actions manuales](./docs/guides/server-actions.md)
- [Mapa de flujo](./docs/guides/mapa-de-flujo.md)
- [Catálogo de componentes](./docs/guides/catalogo-de-componentes.md)
- [Toasts](./docs/guides/toasts.md)
- [Notificaciones](./docs/guides/notificaciones.md)
- [Preferencias de usuario](./docs/guides/preferencias.md)
- [Panel de pantalla](./docs/guides/panel-de-pantalla.md)
- [Temas](./docs/guides/temas.md)
- [Errores y logging](./docs/guides/errores-y-logging.md)
- [Markdown y search](./docs/guides/markdown-y-search.md)
- [Metadata](./docs/guides/metadata.md)
- [Iconos](./docs/guides/iconos.md)
- [Compilación condicional](./docs/guides/compilacion-condicional.md)

## Capacidades incluidas

La base incluye:

- autenticación local y con Ciudadanía Digital
- administración de usuarios, roles y paramétricas (backend NBase)
- `server actions` tipadas
- modales globales
- toasts globales
- formularios con wrappers
- tablas con `useDataTable`
- iconos offline con catálogo central
- metadata por ruta con las etiquetas nativas de React 19
- visualización de Markdown y búsqueda global
- pruebas para stores, UI, acciones protegidas, sesiones y archivos

El editor de plantillas PDF con versiones en NBase está disponible como complemento opcional. Consultar la [guía de instalación](./docs/guides/editor-de-documentos-opcional.md).

## Pantallas de ejemplo

La feature `src/features/demo` reúne las pantallas de referencia del framework (bandeja con server actions, catálogo de componentes, contenedor simple y guía de estilo), servidas bajo `/demo/*` en la sección "Ejemplos" del menú. Sus server actions, contratos y schemas usan el prefijo `demo`.

Para iniciar un proyecto sin ellas, ejecutar:

```bash
bun run demo:remove
```

El comando elimina la feature, `server/actions/demo`, `shared/contracts/demo.contracts.ts` y `shared/schemas/demo`, quita del catálogo de íconos las entradas que solo usaban esas pantallas y regenera el codegen y el paquete de íconos.

Las pantallas de [administración](./docs/guides/administracion.md) (`src/features/admin`) no son ejemplos y se conservan.
