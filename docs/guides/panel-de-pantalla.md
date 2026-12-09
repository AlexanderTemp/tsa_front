# Panel de pantalla

Los shells pueden mostrar un panel contextual asociado a la ruta actual. Hoy lo consume el shell `workspace`, pero `panel` queda disponible como propiedad genérica de ruta para que otros shells puedan reutilizarlo.

En todos los estilos visuales el panel se presenta como encabezado de página sobre el contenido. `title` y `meta` comparten línea, `description` queda debajo con un ancho máximo de 70 caracteres, `content` se muestra después de la descripción y `actionItems` y `actions` se alinean a la derecha. Cada `actionItem` se muestra como botón y su `description` como tooltip. `eyebrow` queda como texto accesible, porque la navegación ya muestra la sección.

## Reglas base

- `title` y `description` de la ruta son la fuente por defecto.
- Si no defines `panel`, no se renderiza panel.
- `panel: true` muestra el panel usando `title` y `description` de la ruta.
- `panel: false` oculta el panel aunque la ruta tenga título y descripción.
- `panel: { ... }` permite añadir o sobrescribir slots del panel.

Ejemplo mínimo:

```tsx
{
  path: paths.dashboard.root,
  title: 'Dashboard',
  description: 'Resumen operativo de la sesión.',
  panel: true,
  element: <DashboardPage />,
}
```

## Configuración desde el manifest

La configuración vive en cada ruta del `manifest.tsx`:

```tsx
{
  path: demoPaths.styleDemo,
  title: 'Estilos',
  description: 'Vista de referencia del tema.',
  panel: {
    eyebrow: 'Ejemplos',
    meta: 'Módulo visual',
    actionItems: [
      {
        id: 'style.open-typography',
        label: 'Ver guía de textos',
        description: 'Abre las variantes de texto de Typography.',
        icon: appIcons.sidebarPage.typography,
        to: demoPaths.typography,
      },
    ],
  },
  element: <StyleDemoPage />,
}
```

En este caso el panel usa el `title` y `description` de la ruta, y solo agrega `eyebrow`, `meta` y acciones.

## Personalizar solo una parte

Es posible sobrescribir solo la descripción y dejar el título de la ruta:

```tsx
panel: {
  description: (
    <>
      Vista para revisar <strong className="font-medium text-foreground">tema y componentes base</strong>.
    </>
  ),
  meta: 'Módulo visual',
}
```

`description` acepta `ReactNode`, por eso puede contener `strong`, links, chips u otros elementos pequeños. La descripción debe mantenerse como texto corto; para composiciones más grandes usar `content`.

## Ocultar título o descripción

Es posible ocultar solo una parte usando `null`:

```tsx
panel: {
  title: null,
  description: null,
  meta: 'Módulo visual',
}
```

Esto es útil cuando la pantalla quiere controlar su propio encabezado o cuando el panel se usará como contenedor de herramientas.

## Contenido personalizado limpio

Para reemplazar el bloque superior por un componente propio, usar `content`. Cuando no hay `title`, `description` ni `meta`, el contenido entra sin margen superior automático.

```tsx
panel: {
  title: null,
  description: null,
  content: <MiPanelContextual />,
}
```

Para reutilizar la etiqueta de sección del layout con control propio, usar la clase `context-panel__label`:

```tsx
panel: {
  title: null,
  description: null,
  content: (
    <div className="space-y-4">
      <p className="context-panel__label">Módulo visual</p>
      <MiPanelContextual />
    </div>
  ),
}
```

## Acciones

Hay dos formas de definir acciones.

Usar `actionItems` cuando el layout debe renderizar una lista consistente:

```tsx
panel: {
  actionItems: [
    {
      id: 'reports.create',
      label: 'Crear reporte',
      description: 'Inicia el flujo de creación.',
      icon: appIcons.action.add,
      to: paths.reports.root,
    },
  ],
}
```

Cada item puede usar:

- `to`: navega a una ruta.
- `onPress`: ejecuta una función.
- `icon`: debe salir de `appIcons`.

Usar `actions` cuando se necesitan controles totalmente personalizados:

```tsx
panel: {
  actions: (
    <div className="flex flex-col gap-2">
      <Button onPress={handleSave}>Guardar</Button>
      <Button onPress={handleCancel} variant="secondary">
        Cancelar
      </Button>
    </div>
  ),
}
```

## Personalización desde la pantalla

Cuando el panel depende de estado, callbacks o datos cargados en la pantalla, usa `useShellPanel`:

```tsx
import { Button } from '@heroui/react'
import { useMemo } from 'react'
import { useShellPanel } from '@/app/shell-panel'

export function ReportsPage() {
  const panel = useMemo(
    () => ({
      description: (
        <>
          Hay <strong className="font-medium text-foreground">12 reportes</strong> pendientes.
        </>
      ),
      actions: (
        <Button onPress={() => console.log('guardar')}>
          Guardar cambios
        </Button>
      ),
    }),
    []
  )

  useShellPanel(panel)

  return <ReportsWorkspace />
}
```

El panel definido con `useShellPanel` se mezcla con el panel del manifest para la ruta actual. Si un campo no se pasa desde la pantalla, se conserva el valor del manifest.

Para ocultar el panel desde una pantalla:

```tsx
useShellPanel(false)
```

## Cuándo usar cada slot

- `title`: título visible del panel. Si no se define, usa el `title` de la ruta.
- `description`: texto breve o `ReactNode` pequeño. Si no se define, usa el `description` de la ruta.
- `eyebrow`: etiqueta contextual. Se expone como texto accesible, porque la cabecera ya muestra la sección.
- `meta`: dato secundario corto. Si es texto, se muestra como etiqueta junto al título.
- `content`: bloque personalizado libre.
- `actions`: bloque personalizado libre para controles.
- `actionItems`: lista estructurada de acciones renderizada por el layout.
