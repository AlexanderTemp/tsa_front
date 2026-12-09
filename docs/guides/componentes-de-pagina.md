# Componentes de página

Una pantalla se arma con componentes de `src/shared/ui` que ya traen sus estilos. Las features no definen tamaños, colores ni bordes propios: así todas las pantallas se ven igual.

## Estructura de una pantalla

- El título y la descripción de la página los muestra el shell a partir de la ruta: declarar `panel: true` en el `manifest.tsx` (ver [Panel de pantalla](./panel-de-pantalla.md)). La página no repite el título.
- El contenido se organiza en bloques con `SectionCard`.
- Las tablas usan `DataTable` (ver [Tablas](./tablas.md)) y los formularios, `AppForm` (ver [Formularios](./formularios.md)).

```tsx
import { DescriptionList } from '@/shared/ui/description-list'
import { SectionCard } from '@/shared/ui/section-card'

export function CuentaPage() {
  return (
    <div className="flex flex-col gap-6">
      <SectionCard description="Datos usados por auditoría y permisos." title="Identidad">
        <DescriptionList
          columns={2}
          items={[
            { label: 'Usuario', value: user.usuario },
            { label: 'Correo', value: user.correo },
          ]}
        />
      </SectionCard>
    </div>
  )
}
```

## Márgenes y ancho

El shell aplica a cada página los márgenes y el ancho máximo del panel de trabajo (1600 px; las páginas de configuración, 1024 px). Una página que necesita otro tamaño declara `layout` en su ruta:

| `layout` | Resultado |
| --- | --- |
| `contained` (por defecto) | Márgenes y ancho máximo del shell. |
| `full` | La página ocupa todo el panel, de borde a borde y con el alto disponible. El encabezado de `panel` tampoco lleva los márgenes del shell. |

```tsx
{
  path: demoPaths.inbox,
  title: 'Bandeja',
  layout: 'full',
  element: <InboxPage />,
}
```

Con `full`, la página define sus propios márgenes y ancho, por ejemplo `<div className="mx-auto w-full max-w-3xl px-6 py-8">` para un contenido angosto. Para llenar el alto, la raíz de la página usa `flex min-h-0 flex-1 flex-col` y desplaza por dentro las zonas largas; si el contenido es más alto que el panel, se desplaza el panel completo. `Inbox` lo hace con `variant="plain"` (ver [Bandeja](./bandeja.md)).

El shell no alinea el encabezado con esos márgenes: si el contenido de una página `full` lleva márgenes propios, no usar `panel` y poner el título dentro de la página, con `Typography.Heading`, para que quede alineado con el contenido.

## Componentes disponibles

| Componente | Archivo | Uso |
| --- | --- | --- |
| `SectionCard` | `section-card.tsx` | Bloque con título, descripción opcional, `aside` (un chip o contador a la derecha) y contenido. |
| `DescriptionList` | `description-list.tsx` | Datos etiqueta/valor, en una o dos columnas y con ícono opcional por dato. |
| `IconTile` | `icon-tile.tsx` | Recuadro con un ícono (o un logo, o unas iniciales) junto a un título. Tonos `neutral`, `primary`, `warning` y `danger`; tamaños `sm`, `md` y `lg`. |
| `StatusView` | `error/status-view.tsx` | Estado vacío o de error: ícono, título, descripción y acciones. Dentro de una pantalla, con `headingLevel={2}` y envuelto en `StatusSection`. |
| `StatusChip` | `status-chip.tsx` | Estado activo/inactivo de un registro. |
| `AppKbd`, `SearchShortcutKbd` | `kbd.tsx` | Teclas y el atajo de la búsqueda global. |

Los componentes de HeroUI sin estilo propio de la aplicación (`Chip`, `Alert`, `Button`, `Typography`, `Accordion`) se usan directamente con sus variantes, sin clases adicionales.

## Reglas de estilo

- Para separar bloques, `flex flex-col gap-6`; dentro de un bloque, los componentes ya traen su espaciado.
- Tamaños de texto con la escala de Tailwind (`text-xs`, `text-sm`), nunca en píxeles (`text-[13px]`).
- Colores con los tokens del tema (`text-muted`, `text-primary`, `bg-content2`), nunca valores fijos.
- Radios con la escala del tema (`rounded-md`, `rounded-lg`, `rounded-xl`), que sigue el `--radius` de cada estilo visual, en lugar de medidas fijas (`rounded-[6px]`).
- Si un patrón visual aparece en dos o más pantallas, agregarlo como componente en `src/shared/ui` en lugar de copiar las clases.

`bun run lint` incluye `check:styles`, que rechaza medidas en píxeles (`text-[13px]`, `max-w-[560px]`) en `src/features`. Biome rechaza además los imports directos de primitivas de HeroUI que tienen un componente propio (`Table`, `Kbd`, `Modal`, `Dropdown` y los campos de formulario).

`bun run check:tailwind` es una verificación opcional y recomendada después de modificar clases. Revisa en `src/`, `shared/` y `scripts/` los valores estáticos de `className`, las propiedades terminadas en `ClassName` y los mapas literales `classNames`. Omite referencias, interpolaciones dinámicas, cadenas de datos y plantillas de generadores. No forma parte de `bun run lint` ni del build.

`bun run check:tailwind --write` aplica la forma canónica de Tailwind CSS 4 (`bg-(--token)` en lugar de `bg-[var(--token)]`, `w-75` en lugar de `w-[300px]`). Las conversiones usan el tema configurado y una fuente raíz de 16 px; las utilidades numéricas resultantes siguen la escala del tema. Revisar el diff antes de integrar. El comando conserva los radios fijos para evitar convertirlos en radios dependientes del estilo visual.
