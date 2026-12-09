# Guía para Agentes AI

ADAS 3 intenta que un agente pueda orientarse rápido y trabajar sin abrir demasiados archivos.

## Criterio de trabajo

El proyecto prioriza soluciones simples, mantenibles y verificables.

- Aplicar criterio `ponytail` en modo `full`: YAGNI, dependencias ya instaladas, capacidades nativas del framework y el menor diff correcto.
- Evitar abstracciones especulativas: interfaces con una sola implementación, factories innecesarias, configuración futura, capas sin valor claro, boilerplate y scaffolding no solicitado.
- No agregar paquetes nuevos si el lenguaje, el framework o una dependencia existente resuelve el caso de forma razonable.
- No debilitar validaciones de entrada, autorización, autenticación, sanitización, manejo de errores, logs operativos, accesibilidad básica, pruebas críticas ni medidas de seguridad.
- Documentar simplificaciones deliberadas con un comentario `ponytail:` cuando exista un límite conocido y una ruta clara para escalar.
- Dejar una verificación mínima ejecutable cuando se introduce lógica no trivial.

## Punto de entrada recomendado

Orden sugerido de lectura:

1. `README.md`
2. `docs/guides/workflow.md`
3. `src/features/<feature>/manifest.tsx`
4. `shared/contracts/<feature>.contracts.ts`
5. `server/actions/<feature>/<feature>.actions.ts`
6. `src/features/<feature>/lib/<feature>.actions.ts`

Esta lectura cubre normalmente:

- la ruta
- el acceso
- la UI
- la action
- el contrato

## Cómo descubrir la arquitectura

### Rutas

- se declaran por feature en `manifest.tsx`
- el router real consume manifests generados

### Modales

- se definen en `src/features/**/modals/*.modal.tsx`
- el shell vive en `src/app/modal/modal-host.tsx`

### Formularios

- `AppForm`
- `FormTextField`
- `FormPasswordField`
- `FormTextArea`
- `FormSelect`
- `FormDatePicker`
- `FormFileField`

### Tablas

- `useDataTable`
- `DataTable`, con columnas `type: 'date' | 'status' | 'actions'`
- `StatusFilterSelect` y `SelectField` para los filtros
- `appToast.confirmAction` para las acciones de fila que cambian datos

### Feedback

- `appToast`
- `AppErrorBoundary`

## Reglas que un agente no debe romper

### No inventar imports crudos si ya existe wrapper

No usar directo:

- `react-hook-form`
- `toast` / `Toast`
- `Iconify`
- primitivas base de HeroUI para forms
- `Modal` para feature modals

Si existe wrapper compartido, se usa el wrapper.

### No mezclar fronteras

- `src/` no importa `server/`
- `server/` no importa `src/`
- `shared/` no importa ni `src/` ni `server/`
- `shared/` usa imports relativos

### No añadir barrels en frontend

Evitar `index.ts` como barrel file dentro de `src/`.

### No memorizar por reflejo

`useMemo`, `useCallback` y `memo` solo para un cálculo costoso o una identidad estable, con todas las dependencias que el cálculo lee. Nunca memorizar algo que lee un store sin suscribirse a él (ver [Arquitectura](./arquitectura.md#memoización)).

### No meter estilo visual custom salvo que la tarea lo pida

Las pantallas se arman con los componentes de `src/shared/ui`, que ya traen sus estilos (ver [Componentes de página](./componentes-de-pagina.md)). En las features no se agregan tamaños, colores ni bordes propios; si un patrón se repite, va a `src/shared/ui`.

## Edición de documentación

La documentación permanente describe el estado actual del proyecto para una persona nueva. No debe funcionar como historial de conversación, bitácora de implementación ni reporte de validación de una sesión.

Buenas prácticas:

- mantener tono formal, impersonal y estable
- usar tildes correctamente
- preferir instrucciones directas y breves
- documentar instalación, configuración, uso, comandos, arquitectura y consideraciones operativas
- eliminar o mover fuera del README principal el contenido que solo registre decisiones de una sesión

Evitar expresiones temporales o conversacionales:

- "ahora se hace X"
- "ya no se hace Y"
- "también se validó en..."
- "se agregó..."
- "se corrigió..."
- "el agente hizo..."
- "como pediste..."

## Estrategia recomendada para cambios

### Si la tarea es nueva

Uso preferente de generadores:

```bash
bun run generate:feature -- --name reports
bun run generate:action -- --feature reports --name load-summary
bun run generate:form -- --feature reports --name report-filter --with-action
```

Si la action llama al backend, generarla desde el contrato en lugar de escribir la llamada: `bun run generate:action -- --list-endpoints` muestra los endpoints disponibles y `--endpoint "MÉTODO /ruta"` genera la entrada, el cuerpo y la respuesta tipados. Las llamadas a NBase se escriben con la ruta literal del contrato (`path: '/users/{id}', params: { id }`); `check:nbase-contract` las recolecta del código.

### Si la tarea toca una feature existente

Archivos de referencia:

- `manifest.tsx`
- `*.actions.ts`
- `*.schema.ts`
- `*.contracts.ts`
- `pages/<nombre>-page.tsx`
- `components/<nombre>-table.tsx` y `components/<nombre>-form.tsx`
- `modals/<nombre>.modal.tsx`

### Si la tarea es transversal

Ubicaciones de referencia:

- `src/shared/ui`
- `src/shared/stores`
- `src/shared/lib`
- `scripts/`

Lo normal es que ya exista una convención.

## Checklist para un agente antes de terminar

1. Generadores usados cuando corresponde.
2. Wrappers y boundaries respetados.
3. Sin barrels nuevos en `src/`.
4. Sin estilo custom innecesario.
5. Documentación actualizada cuando cambia una convención.
6. `bun run lint` ejecutado cuando el cambio lo justifica.
7. `bun run test` ejecutado cuando el cambio lo justifica.
8. `bun run build` ejecutado si cambia runtime o tooling.

## Dónde documentar cambios nuevos

Cuando se modifica una convención del framework, actualizar la guía temática correspondiente:

- forms: `docs/guides/formularios.md`
- tables: `docs/guides/tablas.md`
- administración (usuarios, roles, paramétricas): `docs/guides/administracion.md`
- toasts: `docs/guides/toasts.md`
- notificaciones: `docs/guides/notificaciones.md`
- metadata: `docs/guides/metadata.md`
- search/markdown: `docs/guides/markdown-y-search.md`
- generators: `docs/guides/crear-feature.md`

Cuando el cambio es global o afecta el flujo diario, actualizar también:

- `README.md`
- `docs/guides/workflow.md`
