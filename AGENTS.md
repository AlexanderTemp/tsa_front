# Instrucciones para agentes

Este repositorio es un frontend base con React, Vite y HeroUI, un BFF con Hono y contratos compartidos con NBase. Antes de modificar código, comprobar la rama y `git status`.

Leer `README.md` y `docs/guides/workflow.md` para orientarse. `docs/guides/agentes-ai.md` reúne las convenciones generales. Consultar la guía temática antes de cambiar un generador o un patrón compartido: `crear-feature.md`, `editor-de-formularios.md`, `tablas.md`, `contrato-backend.md`, `mapa-de-flujo.md` y `server-actions.md` en `docs/guides/`.

## Dónde está cada pieza

| Ubicación | Responsabilidad |
| --- | --- |
| `src/features/<feature>/manifest.tsx` | Rutas, acceso, navegación y metadata de la feature. |
| `src/shared/config/paths.ts` o `src/features/<feature>/paths.ts` | Constantes de rutas; algunas features mantienen las suyas localmente. |
| `src/features/<feature>/pages`, `components`, `modals`, `forms`, `lib` | Pantallas, UI, definiciones de modales, specs de formularios y helpers de actions del cliente. |
| `shared/contracts/<feature>.contracts.ts`, `shared/schemas/` | Contratos de actions y validación compartida. |
| `server/actions/<feature>/`, `server/services/<feature>/` | Autorización y ejecución de actions; acceso a NBase desde el BFF. |
| `scripts/`, `src/dev/` | Generadores de consola y herramientas visuales disponibles solo en desarrollo. |

Para seguir un flujo existente, partir del `manifest.tsx` y recorrer la página o tabla, el helper de `lib/`, el contrato en `shared/`, la server action y el servicio. Usar `src/features/admin/` como referencia de CRUD y `docs/guides/catalogo-de-componentes.md` para consultar los wrappers disponibles.

## Crear y mantener código

1. Preferir el Generador de features en `/__dev/features` con `bun run dev`, o los comandos `generate:feature`, `generate:page`, `generate:action`, `generate:form`, `generate:table`, `generate:modal`, `generate:resource` y `generate:crud` de `package.json`. Consultar `--help`, ejecutar `--dry-run` y revisar el diff antes de escribir. Los bloques sueltos no quedan montados automáticamente en una pantalla.
2. Para un recurso paginado de NBase con alta, edición y listado, usar `generate:crud` y declarar por separado `--permissions` de lectura y `--manage-permissions` de modificación. Para una sola operación, consultar `bun run generate:action -- --list-endpoints` y generar la action con `--endpoint "MÉTODO /ruta"`; una tabla remota puede usar esa action con `generate:table --action`.
   Para una operación pequeña sin generador, definir el contrato compartido y el grupo de servidor exportado por defecto; ver `docs/guides/server-actions.md`.
3. El spec `src/features/<feature>/forms/*.form.json` es la fuente de verdad del formulario creado por el editor. Modificarlo en `/__dev/formularios` y regenerar con `bun run generate:form -- --spec <ruta-del-spec>`. No editar manualmente el schema ni el componente que indican que se regeneran desde ese spec. La lógica propia va en la pantalla, modal, action o servicio.
4. Para cambios del contrato de NBase, comparar primero con `bun run check:nbase-contract`. Actualizar el snapshot y los tipos con `bun run generate:nbase-api` solo después de revisar el contrato nuevo. En un CRUD generado, usar **Actualizar desde el contrato** del Mapa de flujo para los cambios compatibles de tabla; revisar por separado formulario, modal, cuerpo de las mutaciones y permisos. No editar a mano `server/generated/`, `shared/generated/` ni `src/app/generated/`; ejecutar el generador correspondiente, incluido `bun run generate:codegen` si cambian manifests, modales o actions.

## Invariantes

- Mantener `src/` como cliente, `server/` como BFF y `shared/` independiente de ambos. No importar `server/` desde `src/` ni usar barrels nuevos en `src/`. En `shared/`, usar imports relativos.
- El cliente no llama directamente a NBase. Usar server actions protegidas y `nbaseRequest` con `path` literal y `params` separados; tipar cuerpos literales con `satisfies NbaseSchema<'Dto'>` y vincular esquemas de respuesta con `nbaseResponse`. Los permisos que ocultan controles en la UI no sustituyen la autorización del BFF.
- Usar los wrappers existentes: `AppForm` y `Form*` para formularios; `useDataTable` y `DataTable` para tablas; `createTableMutationAction` para invalidar datos tras mutaciones; `defineFeatureModal` y el host global para modales; `appToast` y `appIcons` para feedback e iconos. Ver las guías antes de agregar primitivas o estilos propios.
- Priorizar el diff más pequeño y las dependencias existentes. Aplicar YAGNI y evitar abstracciones o comentarios especulativos sin debilitar autenticación, autorización, validaciones de frontera, manejo de errores, logs operativos, accesibilidad ni pruebas críticas. Para lógica no trivial, dejar una verificación ejecutable.

## Verificación y entrega

- Ejecutar las pruebas pertinentes con `bun test <archivo>`; para cambios amplios, `bun run test`. Ejecutar `bun run lint` y `bun run check:types`. Usar `bun run build` cuando cambien runtime, codegen o configuración de compilación. `check:nbase-contract` requiere NBase accesible o `--from <archivo|URL>`; no confundirlo con las pruebas locales.
- Mantener la documentación permanente breve, formal e impersonal: describir el estado actual, no el historial de una sesión. Usar rutas relativas al proyecto y ortografía correcta.
- Crear un commit por cambio coherente después de revisar el diff preparado e incluir solo archivos propios de ese cambio. Conservar las diferencias entre ramas; trasladar un cambio a otra rama solo tras verificar su implementación allí. No hacer push salvo solicitud expresa.
