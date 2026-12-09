# Temas

ADAS 3 usa el sistema de theming de HeroUI v3 basado en `data-theme` y variables CSS.

Referencia oficial:

- https://heroui.com/docs/react/getting-started/theming

## Temas disponibles

- paleta base light/dark
- familias de tema:
  - `light`
  - `dark`
  - `agetic-*`
  - `emerald-*`
  - `teal-*`
  - `navy-*`
  - `blue-*`
  - `indigo-*`
  - `purple-*`
  - `cerise-*`
  - `turquoise-*`
  - `cobalt-*`
- modo `system`
- persistencia en `localStorage`

Cada familia define su variante clara y oscura en `themeFamilies` (`src/shared/config/theme.ts`), junto con los colores que usa la vista previa del selector. `getThemeFamily` y `getThemeMode` resuelven la familia y el modo de un tema concreto. El selector de Apariencia trabaja sobre esos dos ejes: modo (claro, oscuro o sistema) y familia de color.

### Familia Agetic y colores de marca

La familia `agetic-*` sigue el manual de marca AGETIC 2026:

| Color oficial | Valor | Uso en el tema claro | Uso en el tema oscuro |
| --- | --- | --- | --- |
| Cerezo Agetic | `#780F3C` | `--accent` (primario del manual) | `--accent: #EC6E97`, Cerezo aclarado con el mismo matiz |
| Cyan Agetic | `#53BAAA` | `--secondary`, con texto oscuro | `--secondary`, sin cambios |
| Rojo Agetic | `#E50046` | Brillo decorativo (`--glow-a`) | Brillo decorativo, aclarado |

El manual no define valores para fondos oscuros: el Cerezo oficial no contrasta sobre ellos y se usa una versión más clara. El Rojo no se usa como color de acción porque es casi igual a `--danger`.

Los tres colores oficiales también existen como utilidades de Tailwind que no cambian con el tema: `bg-agetic-cerezo`, `fill-agetic-rojo`, `text-agetic-cyan`, etc. Los componentes de marca están en `src/shared/ui/brand`:

- `AgeticLogo`: logo para fondo Cerezo u oscuro (ícono Rojo y texto blanco). Con el lema "Gobierno Digital", el manual exige al menos 48 px de alto.
- `AgeticWeave`: la Urdimbre del manual, para fondos Cerezo.

La pantalla de inicio de sesión usa ambos sobre un panel Cerezo en cualquier tema, porque el manual define el logo sobre los colores de marca y no sobre los de otras familias.

## Dónde está la configuración

- definición de temas y helpers: `src/shared/config/theme.ts`
- store global: `src/shared/stores/theme.store.ts`
- hook de consumo: `src/shared/hooks/use-app-theme.ts`
- provider global: `src/shared/ui/theme/app-theme-provider.tsx`
- variables CSS del tema: `src/styles/themes/adas-theme.css`

## Cómo funciona

El provider aplica dos cosas en `document.documentElement`:

- `data-theme="<tema-resuelto>"`
- clase de modo: `light` o `dark`

Ejemplo:

- `data-theme="agetic-dark"` + clase `dark`
- `data-theme="emerald-light"` + clase `light`

La clase de modo activa la base light/dark.
El `data-theme` específico aplica la familia de color correspondiente.

## Uso

```tsx
import { Button } from '@heroui/react'
import { useAppTheme } from '@/shared/hooks/use-app-theme'

function Example() {
  const { theme, resolvedTheme, changeTheme } = useAppTheme()

  return (
    <Button onPress={() => changeTheme(theme === 'system' ? 'agetic-light' : 'system')}>
      Tema actual: {resolvedTheme}
    </Button>
  )
}
```

Para cambiar solo el modo sin tocar la familia de color, usar `setThemeMode('light' | 'dark' | 'system')`; `themeMode` indica el modo elegido. `ThemeModeMenu` (`src/shared/ui/theme/theme-mode-menu.tsx`) es el menú de modo de la cabecera de la aplicación, del inicio de sesión y de las herramientas de desarrollo.

## Estilos visuales

El estilo visual es independiente del tema y se combina con cualquier familia y modo. Se aplica como `data-style` en `document.documentElement` y se guarda en `localStorage`.

| Estilo | Descripción |
|---|---|
| `relieve` | Superficies con profundidad: sombras marcadas, degradados del tema en el marco y el panel, y acentos con brillo. |
| `minimal` | Superficies planas separadas por bordes finos, sombra mínima y neutros teñidos por el tono del acento. |
| `precision` | Inspirado en Vercel: grises de Geist, cards con sombras apiladas muy suaves, Geist con titulares de tracking negativo, Geist Mono en etiquetas de grupo, cabeceras de tabla y atajos, pestañas subrayadas, botón primario en tinta y secundario blanco con borde. |
| `escenario` (por defecto) | Inspirado en Framer: el negro de Framer, cards rellenas sin borde, botones y pestañas de píldora con el primario en blanco sobre negro, esquinas amplias y titulares grandes con tracking muy negativo. |
| `galeria` | Inspirado en Apple: grises de Apple, cards sin sombra, fuente del sistema, título grande, botones de píldora, buscador relleno, control segmentado, y el sidebar y los menús de macOS, con el acento de la familia de tema como relleno de la selección. |
| `terminal` | Inspirado en OpenCode: el crema y el gris cálido de OpenCode, toda la interfaz en Geist Mono, esquinas de 4 px, ninguna sombra, categorías con `[-]` y `[+]`, estados entre corchetes, selección invertida, pestañas subrayadas y botón primario en tinta. |
| `comunidad` | Inspirado en Discord: grises de Discord, categorías en mayúsculas con la flecha a la izquierda, panel de usuario aparte, menús y tooltips casi negros con el ítem resaltado en el acento y cabeceras separadas por la sombra de Discord. |
| `estudio` | Inspirado en VS Code: grises de sus temas Modern, paneles sin radio separados por líneas, esquinas de 2 px, fuente del sistema, explorador de filas compactas, pestañas de editor, menús con el ítem resaltado, tablas con filas alternas y barras de desplazamiento rectas. |

Todos los estilos comparten el layout. Relieve y Minimal toman de la familia de tema el acento y el tono de sus neutros. Los estilos inspirados usan los grises de su referencia y el acento de la familia en foco, selección, casillas, enlaces y portadas.

Las alertas adoptan la superficie y el borde de cada estilo; Relieve conserva su degradado, brillo interior y aro en el ícono. Los toasts y todos los popovers, incluidos el rango de fechas y el selector de color, toman el radio, el fondo y el borde de los menús del estilo activo; los toasts comparten el ícono de sus alertas. Los tooltips siguen la referencia de cada estilo: invertidos en Precisión y Terminal, oscuros en Escenario y sin flecha en Galería. Los modales y los drawers superiores e inferiores usan `--modal-radius`; en Comunidad, el pie del modal y del drawer va sobre una franja, como en Discord. Las tablas toman el radio y el borde de las cards, y la página activa de la paginación usa la selección del sidebar de cada estilo. En los campos, el fondo de hover y foco sale del `--field-background` de cada estilo y el borde de hover, de su tinta.

Un valor guardado que no corresponde a un estilo disponible se reemplaza por el estilo por defecto. La página **Ejemplos › Estilos** (`/demo/style`) permite cambiar el estilo y revisar cómo se ven los componentes sobre cada superficie; **Ejemplos › Componentes** (`/demo/components`) reúne en pestañas el catálogo de HeroUI, cards, feedback y overlays, navegación, Markdown y el editor, y una tabla virtualizada.

Archivos:

- configuración: `src/shared/config/visual-style.ts`
- store: `src/shared/stores/visual-style.store.ts`
- hook: `src/shared/hooks/use-visual-style.ts` (`const { style, changeStyle } = useVisualStyle()`)
- provider: `src/shared/ui/theme/app-visual-style-provider.tsx`
- estilos: `src/styles/visual-styles.css` (layout, valores por defecto de los tokens de estilo y reglas comunes de los estilos planos) y un archivo por estilo en `src/styles/visual-styles/`; Relieve usa los tokens base de `src/styles/themes/adas-theme.css`
- selector: `src/features/settings/components/style-selector.tsx`; cada vista previa fija su `data-style` y el tema activo en su raíz, de modo que muestra los tokens reales del estilo

### Agregar un estilo

1. Agregar el identificador a `visualStyles` y su texto a `visualStyleMeta` en `src/shared/config/visual-style.ts`, y a la lista `visualStyles` del script inicial de `index.html`, que aplica el estilo guardado antes de cargar React.
2. Crear `src/styles/visual-styles/<estilo>.css` con los tokens comunes y los de cada modo, e importarlo en `src/styles/globals.css`.
3. Si el estilo es plano (sin los degradados ni brillos de Relieve), agregarlo a la lista `:is(...)` de `src/styles/visual-styles.css` y, si sus avisos tienen otra forma, definir `.alert` en su archivo.

La prueba `tests/visual-style.test.ts` verifica que la configuración, `index.html`, las importaciones y la lista de estilos planos coincidan.

### Tipografía y radios

| Token | Valor en Relieve | Uso |
|---|---|---|
| `--app-font-sans`, `--app-font-features`, `--app-tracking` | Inter con `cv11`, `ss01` y `ss03`; tracking 0 | Fuente, variantes OpenType y tracking del cuerpo. |
| `--heading-font`, `--heading-weight`, `--heading-tracking` | Fuente del cuerpo, 600, `-0.012em` | Título del encabezado de página. |
| `--font-mono` | Monoespaciada del sistema | Utilidad `font-mono` de Tailwind; Precisión y Terminal usan Geist Mono. |
| `--button-radius` | `--radius` | Radio de los botones; Escenario y Galería usan píldora. |
| `--card-radius`, `--card-border` | `--radius`, `--border` | Radio de las cards y las tablas y, en los estilos planos, su borde. |
| `--modal-radius` | Sin valor: el de HeroUI (24 px en modales, 16 px en drawers) | Radio de los modales y de los drawers superiores e inferiores en los estilos planos; sin valor propio, el doble de `--radius`, como los menús. Los drawers laterales no tienen radio. |
| `--primary-button`, `--primary-button-hover`, `--primary-button-foreground` | Sin valor: usa `--accent` | Color propio del botón primario, como la tinta de Vercel y OpenCode o el blanco de Framer. |

Geist y Geist Mono vienen de `@fontsource-variable/geist` y `@fontsource-variable/geist-mono`. El navegador solo descarga los archivos de una fuente cuando un estilo la usa. Galería usa la fuente del sistema: SF Pro en macOS e iOS e Inter en el resto.

### Layout

- **Sidebar** (`src/app/layouts/traditional-sidebar.tsx`): marca con nombre y versión, disparador de búsqueda (`Ctrl K` / `⌘K`), navegación agrupada por sección y cuenta de usuario en el pie. Entre 1024 y 1279 px se contrae a solo iconos; desde 1280 px se contrae con el botón de la cabecera; por debajo de 1024 px funciona como drawer, que entra deslizándose sobre un fondo que se oscurece y, cerrado, queda `inert`.
- **Panel de trabajo** (`.app-panel`, en `src/app/layouts/shell-frame.tsx`): desde 1024 px se separa del marco (`.app-shell`) con borde, radio y sombra.
- **Cabecera** (`.app-headbar`): botón del sidebar, ruta de navegación (`ShellBreadcrumb`) y acciones de icono.
- **Encabezado de página**: el panel de contexto de la ruta se muestra sobre el contenido con título, `meta`, descripción y `actionItems` como botones. Ver [Panel de pantalla](./panel-de-pantalla.md).
- **Barras de desplazamiento** (`src/styles/globals.css`): en los navegadores con `::-webkit-scrollbar` (Chrome, Edge, Safari) son siempre visibles, de 12 px, con el pulgar en `--scrollbar` y más oscuro al pasar el cursor o arrastrarlo; en el resto, como Firefox, se usan `scrollbar-width: thin` y `scrollbar-color`. Chrome ignora `::-webkit-scrollbar` si un elemento declara `scrollbar-width` o `scrollbar-color`, y su barra nativa puede ser la superpuesta que se oculta sola, por eso las variables de HeroUI (`--scrollbar-width`, `--scrollbar-color`) quedan en `auto` en esos navegadores. Para ocultar una barra, usar `scrollbar-width: none` (utilidad `scrollbar-none` o `[scrollbar-width:none]`).

Cada estilo define el layout con estos tokens:

| Token | Uso |
|---|---|
| `--shell-background` | Marco de la aplicación y sidebar. |
| `--panel-background` | Panel de trabajo. |
| `--panel-border`, `--panel-radius`, `--panel-shadow` | Separación del panel respecto al marco. |

Relieve los define en `src/styles/themes/adas-theme.css` como degradados con un tinte del acento; los demás estilos, en su archivo de `src/styles/visual-styles/` como colores planos.

### Colores primario y secundario

| Token | Utilidades | Uso |
|---|---|---|
| `--accent` | `bg-primary`, `text-primary` | Color primario: botones `primary`, foco, selección y acentos de los componentes de HeroUI. |
| `--secondary` | `bg-secondary`, `text-secondary` | Color secundario de la familia para acentos propios; ningún componente de HeroUI lo usa. |

Las variantes de `Button` (`primary`, `secondary`, `tertiary`) indican jerarquía, no color: `secondary` usa el fondo neutro (`--default`) con el texto del primario y no toma `--secondary`.

### Capas de superficie

| Capa | Uso |
|---|---|
| `--background` | Base del panel de trabajo; las cards `transparent` dejan ver el panel. |
| `--content1` | Cards `default`, overlays y campos. |
| `--content2` | Cards `secondary` y casillas dentro de una card (por ejemplo `bg-content2/70`). |
| `--content3` | Cards `tertiary`. |

Cada variante conserva su capa también dentro de otra card. En modo claro las capas secundarias son más oscuras que `--content1`; en oscuro, más claras, de modo que una casilla `content2` se distingue de su card en ambos modos. Relieve agrega sombras (`--surface-shadow-0` a `--surface-shadow-2`) y degradados en `secondary` y `tertiary`; los estilos planos usan colores planos y su propia escala de sombras, de ninguna en Terminal a las sombras apiladas de Precisión.

En Minimal, los neutros (`--background`, `--content1` a `--content4`, `--foreground`, `--muted`, bordes y campos) se derivan del tono de `--accent` con `oklch(from var(--accent) …)`, de modo que cada familia obtiene grises con su propia temperatura. Los navegadores sin soporte para esa sintaxis (anteriores a Chrome 119, Firefox 128 o Safari 18) reciben neutros fijos definidos en un bloque `@supports` del mismo archivo. Los estilos inspirados fijan los valores de su referencia y no necesitan ese bloque.
