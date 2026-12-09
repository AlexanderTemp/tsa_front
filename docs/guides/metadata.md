# Metadata en ADAS 3

ADAS 3 separa el metadata en dos niveles:

- `index.html` para el fallback estático base
- `PageMetadata` y los `manifest` de rutas para el metadata dinámico por página

## Regla base

- Declarar `title`, `description` y opcionalmente `noIndex` en el `manifest` de la feature.
- No montar `PageMetadata` dentro de las páginas: ya está montado una vez en `src/app/layouts/root-layout.tsx` y una segunda instancia duplica las etiquetas del `<head>`.

## Capa estática

El archivo base vive en:

- `index.html`

Metadatos requeridos antes de la hidratación de la app:

- `charset`
- `viewport`
- `application-name`
- `description`
- `theme-color`
- `og:*` básicos
- `twitter:*` básicos
- `manifest.webmanifest`
- `favicon`

Esta capa funciona como fallback inicial y es la que leen los servicios que generan vistas previas de enlaces sin ejecutar JavaScript.

## Capa dinámica por rutas

Cada ruta puede declarar metadata en su manifest:

```tsx
{
  access: 'protected',
  shell: 'workspace',
  path: paths.dashboard.root,
  title: 'Dashboard',
  description: 'Resumen operativo y estado actual de la sesión dentro de ADAS 3.',
  noIndex: true,
  element: <DashboardPage />,
}
```

El router coloca eso en `handle`, y `PageMetadata` lo usa como valor por defecto.

## Wrapper del framework

La capa compartida vive en `src/shared/ui/page/page-metadata.tsx` y no requiere proveedor. Las etiquetas que ya existen en `index.html` (título, `description`, `og:title`, `og:description`, `twitter:title` y `twitter:description`) se actualizan en su lugar para no duplicarlas; las demás (`robots`, `keywords`, `canonical` y `og:url`) las eleva React 19 al `<head>`. Los valores constantes de la aplicación (`application-name`, `og:site_name`, `og:type` y `twitter:card`) se declaran solo en `index.html`.

`PageMetadata` resuelve por defecto:

- `title`
- `description`
- `robots`
- `canonical`
- `og:title`
- `og:description`
- `og:url`
- `twitter:title`
- `twitter:description`

## Cuándo usar `noIndex`

En esta base conviene activarlo para:

- login
- callbacks de autenticación
- dashboard y áreas internas

Si una página debe ser pública y indexable, define `noIndex: false` en el manifest o no lo declares.

## Canonical

Si no se pasa `canonical`, `PageMetadata` lo resuelve con la URL actual del navegador.

`PageMetadata` también acepta `canonical` y `keywords` explícitos para el caso en que el layout raíz necesite fijarlos.

## Relación con `robots.txt`

La base también incluye:

- `public/robots.txt`

Eso ayuda a marcar áreas internas, pero no reemplaza `noIndex`. Ambos cumplen roles diferentes.

## Relación con `manifest.webmanifest`

La base incluye:

- `public/manifest.webmanifest`

Eso cubre la capa PWA mínima del proyecto. No reemplaza el metadata SEO, solo la complementa.
