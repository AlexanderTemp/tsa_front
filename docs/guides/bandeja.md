# Bandeja (Inbox)

`Inbox` (`src/shared/ui/inbox.tsx`) muestra elementos como una bandeja de correo: carpetas, lista con búsqueda y panel de detalle. Sirve para mensajes, notificaciones de trámites, solicitudes pendientes o cualquier lista que se lee de a un elemento. La pantalla de ejemplo es **Ejemplos › Bandeja** (`src/features/demo/pages/inbox-page.tsx`).

## Estado: el mismo de las tablas

`Inbox` recibe el estado de `useDataTable`, igual que `DataTable`: la búsqueda con retardo, el paginado, la carga con SWR, la recarga tras una mutación, el botón **Actualizar** junto al buscador (en bandejas remotas) y los errores funcionan igual. La carpeta es un filtro más en `fetchData`, y los contadores de cada carpeta llegan en `extraData` del resultado. Con `pagination: 'infinite'`, como en la pantalla de ejemplo, la lista carga la página siguiente al llegar al final en lugar de mostrar el paginador (ver [Carga continua](./tablas.md#carga-continua)).

```tsx
const [folder, setFolder] = useState('inbox')
const table = useDataTable({ fetchAction: loadInboxTableAction, fetchData: { folder }, pagination: 'infinite' })
const unread = (table.extraData as InboxExtraData | null)?.unreadByFolder ?? {}

return (
  <Inbox
    ariaLabel="Mensajes"
    table={table}
    folder={folder}
    folders={folderDefinitions.map(definition => ({ ...definition, count: unread[definition.id] }))}
    onFolderChange={setFolder}
    entry={message => ({
      sender: message.sender.name,
      subject: message.subject,
      preview: message.preview,
      date: message.receivedAt,
      isUnread: message.isUnread,
      labels: message.labels,
    })}
    renderDetail={message => <p className="whitespace-pre-line">{message.body}</p>}
    actions={message => [{ icon: appIcons.inbox.archive, id: 'archive', label: 'Archivar', onAction: () => archive(message) }]}
    onOpen={message => markAsRead(message)}
  />
)
```

La server action del listado recibe el descriptor de la tabla (`page`, `rowsPerPage`, `filterValue` y `fetchData.folder`) y responde `{ items, total, extraData }`. Las acciones que cambian elementos se crean con `createTableMutationAction` para que la lista se recargue sola.

## Props

| Prop | Uso |
| --- | --- |
| `entry` | Cómo se ve cada elemento: `sender`, `subject`, `preview`, `date`, `isUnread`, `labels`. La lista y el encabezado del detalle tienen estilos fijos. |
| `renderDetail` | Contenido del elemento abierto. |
| `actions` | Acciones del elemento abierto (`RowAction`, igual que en las tablas), como botones en el encabezado del detalle. `isDanger` las muestra en rojo. |
| `folders`, `folder`, `onFolderChange` | Carpetas con ícono y contador opcional. Sin ellas, la bandeja muestra solo la lista y el detalle. |
| `onOpen` | Se llama al abrir un elemento, por ejemplo para marcarlo como leído. |
| `emptyContent`, `searchPlaceholder`, `getItemId` | Texto sin resultados, texto del buscador e identificador de cada elemento (por defecto, `item.id`). |
| `variant` | `card` (por defecto): recuadro con borde y alto propio, para una página con los márgenes del shell. `plain`: sin borde y con el alto disponible, para una ruta con `layout: 'full'` (ver [Márgenes y ancho](./componentes-de-pagina.md#márgenes-y-ancho)). |

## Comportamiento

- Según el ancho disponible (container queries) muestra tres columnas; las carpetas en un selector sobre la lista; o la lista y el detalle por separado, con un botón para volver.
- La lista es un `ListBox` accesible: se recorre con las flechas y se abre con Enter.
- El detalle se cierra al cambiar de carpeta o cuando el elemento abierto deja la lista (se movió, se eliminó o se cambió de página).
- Las fechas de los últimos seis días se muestran como tiempo relativo ("Hace 3 horas"); las anteriores, con fecha.

## Bandeja o tabla

Usar `Inbox` cuando cada elemento se lee entero y la lista sirve para elegir cuál; usar `DataTable` cuando se comparan varios campos entre filas, se ordena por columnas o se actúa sobre varias filas a la vez.
