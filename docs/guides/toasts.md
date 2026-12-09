# Toasts

ADAS 3 usa HeroUI `Toast`, pero la API pública del framework no es `Toast` directo sino la capa compartida en `src/shared/ui/toast`.

Los toasts son mensajes inmediatos y temporales. Para avisos que deben quedar disponibles para revisarlos después se usa el [centro de notificaciones](./notificaciones.md).

## Regla

- Usar `AppToastProvider` solo en el arranque global de la app.
- Usar `appToast` en features, tablas, formularios y acciones cliente.
- No importar `Toast`, `toast`, `ToastQueue` ni `toastQueue` desde `@heroui/react` fuera de `src/shared/ui/toast`.

## Provider global

El provider está montado en `src/app/App.tsx`:

```tsx
<AppToastProvider />
```

No declarar otro provider en páginas, layouts ni features.

## API de uso

Archivo: `src/shared/ui/toast/app-toast.ts`

```ts
import { appToast } from '@/shared/ui/toast/app-toast'

appToast.success('Rol actualizado correctamente.')
appToast.error('No se pudo actualizar el rol.')
appToast.info('Se inició la sincronización.')
appToast.warning('Revisa los datos antes de continuar.')
```

## Confirmaciones

Si una acción necesita confirmación ligera y no un modal completo:

```ts
appToast.confirm('Inactivar rol ADMINISTRADOR', {
  description: 'Se inactivará el rol seleccionado.',
  confirmLabel: 'Inactivar',
  onConfirm: () => toggleRole(),
  variant: 'warning',
})
```

## Loading y promesas

```ts
const toastId = appToast.loading('Guardando cambios...')

try {
  await saveSomething()
  appToast.close(toastId)
  appToast.success('Cambios guardados.')
} catch (error) {
  appToast.close(toastId)
  appToast.error('No se pudo guardar.')
}
```

```ts
appToast.promise(saveSomething(), {
  loading: 'Guardando cambios...',
  success: 'Cambios guardados.',
  error: 'No se pudo guardar.',
})
```

## Resultados de server actions

Si una acción devuelve `status: 'success' | 'error'`, se puede reutilizar:

```ts
appToast.fromActionResult(result, {
  successMessage: 'Operación completada correctamente.',
  errorMessage: 'No se pudo completar la operación.',
})
```

## Convención

- `toast` para feedback efímero de acciones.
- `appToast.confirm(...)` para confirmaciones ligeras sin abrir modal.
- errores de validación siguen yendo en el formulario.
- errores de carga estructurales siguen yendo en `ErrorBoundary`, `Alert` o estados vacíos.
