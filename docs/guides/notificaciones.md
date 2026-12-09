# Notificaciones

El centro de notificaciones de la cabecera reúne avisos persistentes para la persona usuaria: resultados de procesos, advertencias o errores que conviene revisar más tarde. Para mensajes inmediatos que no necesitan quedar registrados se usan los [toasts](./toasts.md).

## API

Archivo: `src/shared/stores/notification.store.ts`

```ts
import { notificationActions } from '@/shared/stores/notification.store'

notificationActions.add({
  title: 'Exportación lista',
  description: 'El reporte mensual se generó correctamente.',
  tone: 'success',
  to: '/reportes/mensual',
})
```

| Campo | Descripción |
|---|---|
| `title` | Texto principal, obligatorio. |
| `description` | Detalle opcional; el panel muestra hasta dos líneas. |
| `tone` | `info` (por defecto), `success`, `warning` o `danger`. Define el icono y el color. |
| `to` | Ruta interna opcional (empieza con `/`). Al abrir la notificación se marca como leída y el router navega a esa ruta. Las direcciones externas se ignoran. |

Otras acciones: `setRead(id, read?)`, `markAllAsRead()`, `remove(id)` y `clear()`. Para leer el estado en componentes se usa `useNotificationSelector(snapshot => snapshot.items)`.

## Panel de la cabecera

`HeadbarNotifications` (`src/app/layouts/headbar-notifications.tsx`) muestra el número de notificaciones sin leer en el icono de la campana. El panel se abre con `DropdownResponsive`: como menú bajo la campana en escritorio y como hoja inferior hasta 768 px de ancho. Ofrece:

- filtro entre todas y las no leídas;
- marcar una notificación como leída o no leída, o todas como leídas;
- eliminar una notificación, o todas tras confirmar;
- tiempo relativo de cada aviso ("Hace 5 minutos"), que se actualiza mientras el panel está abierto.

## Almacenamiento

- La lista se guarda en `localStorage` por usuario (`app_notifications_v1:<id>`) y conserva las 50 más recientes.
- `startNotificationSync()`, llamado en `src/main.tsx`, carga la lista del usuario al iniciar sesión, la vacía en memoria al cerrarla (sin borrar lo guardado) y la mantiene igual en todas las pestañas abiertas.
- Al leer `localStorage` se descartan las entradas con forma inválida o con rutas que no son internas.

El almacenamiento es local al navegador: las notificaciones no se comparten entre dispositivos y son visibles para quien tenga acceso al perfil del navegador, por lo que no deben contener datos sensibles. Si el backend incorpora notificaciones, `notificationActions.add` sigue siendo el punto de entrada para mostrarlas en el panel.
