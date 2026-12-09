# Iconos en ADAS 3

Los iconos deben pasar siempre por la capa compartida del framework.

## Regla base

- Usar `AppIcon` desde `@/shared/ui/icon`.
- Usar iconos declarados en `appIcons`.
- No importar `@iconify/react` ni `@iconify/react/dist/offline` directamente fuera de `src/shared/ui/icon`.
- No usar strings sueltos tipo `lucide:search` dentro de features.

## Motivo

Esto evita:

- que distintas personas usen iconos diferentes para la misma acción
- imports directos dispersos por toda la app
- dependencias de packs instaladas pero no usadas
- fetch de iconos en runtime

## Catálogo central

El catálogo vive en:

- `src/shared/ui/icon/catalog.ts`

Para que todos los iconos se vean iguales, usar la misma variante en todo el catálogo. Los de Solar, que usan la aplicación y las herramientas de desarrollo (`src/dev/form-builder/core/icon-names.ts`), van en `bold-duotone` (`solar:<nombre>-bold-duotone`). Un icono de otro pack se elige con un estilo equivalente.

Ejemplo:

```ts
import { appIcons } from '@/shared/ui/icon/catalog'

const dashboardIcon = appIcons.page.dashboard
const logoutIcon = appIcons.action.logout
```

El **Catálogo de iconos** de las herramientas de desarrollo (`/__dev/iconos`, con `bun run dev`) muestra cada icono de `appIcons` con su referencia (`appIcons.action.add`) y su nombre de Iconify, y los copia; se filtra por cualquiera de los dos y se ve en color neutro, primario o secundario del tema. Su sección desplegable **Cómo agregar iconos o una familia de iconos** resume los pasos de esta guía y enlaza el [listado de Iconify](https://icon-sets.iconify.design/).

## Wrapper

El componente base vive en:

- `src/shared/ui/icon/app-icon.tsx`

Uso recomendado:

```tsx
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'

<AppIcon icon={appIcons.action.refresh} size={18} />
```

## Bundle local

Los iconos se compilan localmente a un bundle offline:

```bash
bun run generate:icons
```

El archivo generado queda en:

- `src/shared/ui/icon/iconify-bundle.json`

La app registra ese bundle al iniciar, por lo que no necesita resolver iconos por red en runtime.

## Packs no usados

Los paquetes `@iconify-json/*` no usados se revisan con:

```bash
bun run check:icons
```

## Restricción del framework

`biome.json` bloquea imports directos de Iconify fuera de `src/shared/ui/icon`, así el editor muestra el error en tiempo real.

## Navegación y manifests

Las rutas que declaran `navigation` aceptan iconos del catálogo. El shell decide cómo renderizarlos, por ejemplo como sidebar o tabs:

```tsx
import { appIcons } from '@/shared/ui/icon/catalog'

{
  path: paths.dashboard.root,
  title: 'Dashboard',
  navigation: {
    id: 'dashboard.root',
    icon: appIcons.page.dashboard,
  },
  element: <DashboardPage />,
}
```

## Generador de features

`generate:feature` puede dejar el icono conectado desde el arranque:

```bash
bun run generate:feature -- --name audit-log --icon page.dashboard
```

La flag `--icon` valida contra `appIcons`, así evita rutas inventadas o strings sueltos.
