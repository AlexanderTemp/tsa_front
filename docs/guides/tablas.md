# Tablas

Una tabla se arma con dos piezas:

- `useDataTable` (`src/shared/hooks/use-data-table.ts`): estado de búsqueda, paginación (o carga continua), orden y selección, y carga de datos locales o remotos (con caché de SWR).
- `DataTable` (`src/shared/ui/data-table.tsx`): la tabla completa con estilos fijos. Incluye buscador, filtros, botón de actualizar (en tablas remotas), menú de columnas, acciones de la barra, botón de crear, filas, estados de carga, vacío y error (con "Reintentar"), y paginación o carga continua.

La pantalla solo declara columnas y textos. `DataTable` no acepta clases ni estilos: todas las tablas se ven igual.

## Ejemplo completo

```tsx
import { useState } from 'react'
import { useDataTable } from '@/shared/hooks/use-data-table'
import { CellStack, DataTable } from '@/shared/ui/data-table'
import { type StatusFilter, toIsActiveFilter } from '@/shared/lib/status-filter'
import { StatusFilterSelect } from '@/shared/ui/data-table-filters'

export function ProductosPage() {
  const [status, setStatus] = useState<StatusFilter>('all')
  const table = useDataTable({
    fetchAction: loadProductosTableAction,
    fetchData: { isActive: toIsActiveFilter(status) },
  })

  return (
    <DataTable
      ariaLabel="Productos"
      columns={[
        { id: 'name', header: 'Producto', isRowHeader: true, cell: item => <CellStack primary={item.name} secondary={item.code} /> },
        { id: 'stock', header: 'Stock', cell: item => item.stock },
        { type: 'date', id: 'createdAt', header: 'Creado', value: item => item.createdAt },
        { type: 'status', isActive: item => item.isActive },
        { type: 'actions', actions: item => ({ label: item.name, onEdit: () => openProductoFormModal({ record: item }) }) },
      ]}
      createAction={{ label: 'Nuevo producto', onPress: () => openProductoFormModal() }}
      emptyContent="No hay productos que coincidan con los filtros."
      filters={<StatusFilterSelect onChange={setStatus} value={status} />}
      searchPlaceholder="Buscar por nombre o código…"
      table={table}
    />
  )
}
```

Las tablas de [administración](./administracion.md) (`src/features/admin/components/*-table.tsx`) son la referencia de uso real.

## Columnas

Cada columna es un objeto. Sin `type`, la celda muestra lo que devuelva `cell`. Con `type`, la tabla aplica el formato común:

| `type` | Propiedades | Resultado |
| --- | --- | --- |
| (ninguno) | `id`, `header`, `cell` | Contenido libre. |
| `'date'` | `id`, `header`, `value`, `withTime?` | Fecha `dd/mm/aaaa` (con hora si `withTime`). |
| `'status'` | `isActive`, `extra?` | Chip "Activo"/"Inactivo"; `extra` agrega chips al lado, por ejemplo "Bloqueado". |
| `'actions'` | `actions` | Menú de tres puntos de la fila. Va siempre al final. |

Reglas comunes:

- `null`, `undefined` o `''` se muestran como "—". No hace falta escribir el guion en cada celda.
- `isRowHeader: true` en la columna que nombra el registro (normalmente la primera).
- `allowsSorting: true` habilita el orden por esa columna; el encabezado muestra un indicador de orden y, en la columna ordenada, la dirección. En modo remoto, el servidor recibe el `id` de la columna en `sortDescriptor`; con NBase, `toPageQuery(descriptor, sortFields)` lo traduce al parámetro `sort` del backend.
- `CellStack` muestra un dato principal y uno secundario debajo (correo, código). Con `isSecondaryMono` el secundario usa fuente monoespaciada.
- Para un formato que se repite en dos o más tablas, agregar un `type` en `DataTable` en lugar de copiar el JSX.
- `isSearchable={false}` oculta el buscador cuando el backend no admite búsqueda por texto (por ejemplo, el historial de auditoría).

## Columnas visibles y orden

El botón **Columnas** de la barra de la tabla oculta columnas y cambia su orden: cada columna se arrastra desde su ícono, también con el teclado (Enter sobre el ícono, flechas y Enter para soltar). **Restablecer** vuelve a las columnas y al orden declarados.

- La elección se guarda en las [preferencias del usuario](./preferencias.md) (`tableColumns`) con el `ariaLabel` de la tabla como clave: dos tablas con el mismo `ariaLabel` comparten la elección y cambiarlo la descarta.
- La columna con `isRowHeader` no se oculta y la de acciones queda siempre al final, fuera del menú. Siempre queda al menos una columna visible.
- Una columna que se agrega a la tabla después de que el usuario guardó su elección aparece al final.
- Con una sola columna configurable, el botón no se muestra.

## Acciones por fila

La columna `type: 'actions'` recibe, por cada fila, las props de `RowActions` (`src/shared/ui/row-actions.tsx`):

- `label`: nombre del registro para los lectores de pantalla ("Acciones para Ana Quispe").
- `onEdit`: agrega "Editar" como primera opción.
- `actions`: otras opciones (`icon`, `id`, `label`, `onAction`, `isDanger`).

Las acciones que cambian datos se confirman con `appToast.confirmAction`, que ejecuta la server action y muestra su resultado:

```tsx
{
  icon: appIcons.action.remove,
  id: 'delete',
  isDanger: true,
  label: 'Eliminar',
  onAction: () =>
    appToast.confirmAction(`Eliminar ${item.name}`, {
      action: () => deleteProductoAction({ id: item.id }),
      confirmLabel: 'Eliminar',
      description: 'Esta acción no se puede deshacer.',
      variant: 'danger',
    }),
}
```

Usar `variant: 'danger'` para eliminar y `'warning'` para inactivar.

## Acciones de la barra

`createAction` es la acción principal de la barra: un botón con el ícono de agregar, siempre al final. Las demás acciones de la tabla completa (importar, exportar, operar sobre las filas seleccionadas) van en `toolbarActions`, como botones secundarios antes del botón de crear:

```tsx
<DataTable
  ariaLabel="Productos"
  columns={columns}
  createAction={{ label: 'Nuevo producto', onPress: () => openProductoFormModal() }}
  selectionMode="multiple"
  toolbarActions={[
    { icon: appIcons.action.upload, id: 'import', label: 'Importar', onPress: () => openImportarProductosModal() },
    {
      icon: appIcons.action.deactivate,
      id: 'deactivate-selected',
      isDisabled: table.selectedKeys !== 'all' && table.selectedKeys.size === 0,
      label: 'Inactivar seleccionados',
      onPress: () => confirmDeactivateSelected(table.selectedKeys),
    },
  ]}
  table={table}
/>
```

Cada acción recibe `id`, `label`, `onPress` y, opcionalmente, `icon` e `isDisabled`. Para ocultar una acción según permisos, no incluirla en el arreglo.

## Filtros

`filters` se muestra junto al buscador. Para filtrar en el servidor, el valor del filtro va en `fetchData`; al cambiar `fetchData`, la tabla vuelve sola a la primera página.

- `StatusFilterSelect` (`src/shared/ui/data-table-filters.tsx`): filtro "Todos / Activos / Inactivos". `toIsActiveFilter` (`src/shared/lib/status-filter.ts`) lo convierte al `isActive` que espera la action.
- `SelectField` (`src/shared/ui/form/select-field.tsx`): cualquier otro filtro de opciones, ya con el ancho de filtro.

## Modo local

Para un arreglo que ya está en memoria:

```tsx
const table = useDataTable({
  localItems: rows,
  searchKeys: ['owner', 'status'],
  initialSortDescriptor: { column: 'updatedAt', direction: 'descending' },
})
```

La búsqueda, el orden y la paginación ocurren en el navegador.

## Modo remoto

Cuando el listado viene de una server action, adaptarla con `createTableFetchAction`:

```tsx
const loadRolesTableAction = createTableFetchAction('admin.loadRoles')

const table = useDataTable({
  fetchAction: loadRolesTableAction,
  initialSortDescriptor: { column: 'name', direction: 'ascending' },
})
```

El hook envía al servidor un descriptor con `page`, `rowsPerPage`, `filterValue`, `sortDescriptor` y `fetchData`, y espera `items`, `total` y opcionalmente `extraData`.

Cada combinación de página, búsqueda, orden y filtros tiene su propia entrada en la caché de SWR: al volver a una tabla los datos aparecen de inmediato y se revalidan en segundo plano, y una respuesta lenta nunca reemplaza a la página actual.

`fetchData` admite objetos literales en línea, porque el hook los compara por contenido. No incluir valores que cambian en cada render, como `new Date().toISOString()`.

### Listados paginados de NBase

Una action generada desde un listado paginado de NBase (`generate:action --endpoint "GET /instructors"`) recibe los parámetros del endpoint y devuelve su respuesta (`{ items, meta }`). `createNbaseListFetchAction` (`src/shared/lib/table-action.ts`) la adapta a la tabla sin cambiar la action:

```tsx
const listInstructorsTableAction = createNbaseListFetchAction('capacitaciones.listInstructors')

const table = useDataTable({ fetchAction: listInstructorsTableAction, fetchData: { specialty: 'FRONTEND' } })
```

- `page` y `rowsPerPage` se envían como `page` y `limit`; el texto del buscador, como `search`.
- La columna ordenada se envía como `sort` con el `id` de la columna, precedido de `-` en orden descendente: el `id` de una columna ordenable debe ser un valor que el endpoint admite en `sort`.
- `fetchData` lleva los demás filtros del endpoint, con sus tipos del contrato (`isActive`, `specialty`, etc.).
- Las filas toman su tipo de la respuesta de la action, y el total sale de `meta.total`.

## Mutaciones

Las actions que modifican un recurso se crean con `createTableMutationAction`, indicando qué tablas invalidan:

```tsx
const setRoleActiveAction = createTableMutationAction('admin.setRoleActive', loadRolesTableAction)
```

Tras una respuesta exitosa se revalidan todas las variantes montadas de esas tablas. No llamar a `table.refresh()` después de guardar o eliminar.

En una tabla remota, el botón **Actualizar** de la barra vuelve a pedir la página visible (en carga continua, todas las páginas cargadas), por ejemplo para ver cambios de otros usuarios. En la auditoría, al actualizar con un filtro de período, se recalcula `from` y la consulta comienza en la primera página; el valor se conserva durante las páginas siguientes. El ícono gira mientras la tabla se revalida.

## Carga continua

Con `pagination: 'infinite'`, la página siguiente se agrega al final de las filas al acercarse al final de la lista, en lugar de reemplazar a la anterior con el paginador. Es opcional y se elige por tabla:

```tsx
const table = useDataTable({
  fetchAction: loadAuditEventsTableAction,
  initialRowsPerPage: 20,
  pagination: 'infinite',
})
```

- `DataTable` se desplaza dentro de un contenedor con altura máxima y encabezado fijo, e `Inbox`, dentro de su lista. El pie muestra cuántas filas hay cargadas del total y, si falla una página siguiente, el error con "Reintentar" debajo de las filas ya cargadas.
- `rowsPerPage` es el tamaño de cada página pedida al servidor. Cada página tiene su propia entrada en la caché de SWR (`useSWRInfinite`).
- Una búsqueda, un orden o un filtro nuevos vuelven a la primera página y al inicio de la lista.
- Una mutación con `createTableMutationAction` vuelve a pedir todas las páginas cargadas, una petición por página.
- Si la respuesta incluye `nextCursor`, la siguiente petición envía ese cursor; cuando no se ofrece, se usa paginación por desplazamiento (`page` y `limit`). Las filas se identifican por `id` y las repetidas se descartan. Con desplazamiento, las altas y bajas entre peticiones pueden alterar el orden visible u omitir filas.
- El historial de auditoría incluye `nextCursor` en todas las respuestas; es `null` en modo numerado y al final del recorrido por cursor. En modo cursor se envía el valor recibido para pedir la página siguiente. Los eventos se ordenan por fecha descendente, desempatando por `id`. El filtro de período fija `from` al seleccionar el período o cambiar la acción, y conserva ese valor durante la carga continua.
- Los listados paginados de NBase aceptan como máximo 100 filas por petición. El servidor del frontend reenvía `rowsPerPage` sin recortarlo; un valor mayor recibe el error de validación 400 del backend.
- En modo local, las filas en memoria se muestran de a una página.

Usar la carga continua en listas que se recorren en orden, como historiales o bandejas (la auditoría y **Ejemplos › Bandeja**). Para buscar un registro concreto, conocer su posición o compartir una página, mantener la paginación.

## Matriz de casillas

`CheckboxMatrix` (`src/shared/ui/checkbox-matrix.tsx`) cruza dos listas con una casilla por celda, como la matriz de permisos por rol. Recibe `rows` y `columns` (`id`, `header` y `label`, que nombra cada casilla para los lectores de pantalla), `isSelected`, `isDisabled`, `isChanged` (resalta la casilla modificada) y `onToggle`; sin `onToggle` muestra la matriz en modo lectura. `toolbar` ocupa la barra superior, por ejemplo con los botones de guardar y descartar.

La primera columna queda fija al desplazar en horizontal. La matriz es una sola parada de tabulación: las flechas se mueven entre casillas y Espacio marca o desmarca.

## Tabla virtualizada

Para miles de filas locales que se recorren con scroll en lugar de paginarse, `Table` de HeroUI se envuelve en `Virtualizer` con `layout={TableLayout}`: solo monta las filas visibles. Requiere una altura fija en `Table.Content` y un alto de fila conocido (`layoutOptions={{ rowHeight, headingHeight }}`). El encabezado queda fijo al desplazar, por lo que `Table.Header` lleva el fondo de la superficie (`bg-content1!`): los estilos visuales planos dejan las columnas sin fondo. `DataTable` no se virtualiza: muestra una página o las páginas ya cargadas.

## Generadores

- `bun run generate:table -- --feature <feature> --name <nombre> --title "<Título>" --action <action>` crea `components/<nombre>-table.tsx` sobre una action de listado paginado de NBase, con las columnas, el orden, el buscador y el filtro de estado que indica el contrato; sin `--action`, con datos locales de ejemplo (ver [Crear features](./crear-feature.md#agregar-tablas-a-una-feature-existente)).
- `bun run generate:crud` crea la tabla remota del recurso con sus columnas, el menú de acciones y la confirmación de borrado (ver [Crear features](./crear-feature.md)).

## Reglas

- Una tabla usa `useDataTable` + `DataTable` (o `CheckboxMatrix` para una matriz de casillas). No armar tablas con `Table` de HeroUI en las features.
- La carga remota pasa por server actions, no por `fetch` en el componente.
- Los datos remotos pertenecen a SWR; no copiarlos a un store de `@xstate/store`.
- Las mutaciones usan `createTableMutationAction` para mantener la caché coherente.

Para listas que se leen de a un elemento (mensajes, solicitudes), ver [Bandeja (Inbox)](./bandeja.md), que usa el mismo `useDataTable`.
