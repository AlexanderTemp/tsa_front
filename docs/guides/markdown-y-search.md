# Markdown y Search en ADAS 3

La base incluye una capa compartida para renderizar Markdown y una búsqueda tipo command palette basada en los manifests de features.

## Markdown

Componente:

```tsx
import { Markdown } from '@/shared/ui/markdown/markdown'
```

Ejemplo (un archivo `.md` importado expone el contenido en `body` y el front matter en `attributes`):

```tsx
import changelog from './CHANGELOG.md'

<Markdown>{changelog.body}</Markdown>
```

Qué incluye:

- GFM (`remark-gfm`): tablas, listas de tareas, tachado y enlaces automáticos; y emojis con `remark-gemoji`.
- Estilos tipográficos de la clase `.markdown` (`src/styles/markdown.css`) con los colores del tema y modo oscuro. El tamaño se hereda del contenedor: `className="text-sm"` reduce todo el contenido.
- Bloques de código con lenguaje, botón de copiar y resaltado para `bash`, `css`, `diff`, `javascript`, `json`, `markdown`, `sql`, `typescript`, `xml`/`html` y `yaml`. Otros lenguajes se muestran como texto.
- Enlaces: las rutas que empiezan con `/` navegan con el router; los enlaces `http(s)` abren en otra pestaña; `mailto:` y anclas `#` son enlaces normales.
- Encabezados con `id` para enlazarlos con `#`.

Seguridad:

- El HTML incrustado se sanitiza por defecto: se eliminan scripts, eventos, estilos y clases (salvo las de lenguaje de los bloques de código), y solo se aceptan enlaces `http`, `https` y `mailto`.
- `useSanitize={false}` inserta el HTML tal cual; usarlo solo con contenido propio del repositorio, nunca con texto de usuarios.

El contenido de `FormRichTextEditor` es Markdown y se muestra con este componente; el editor usa la misma clase `.markdown`, así que lo escrito se ve igual que lo publicado.

Regla:

- no importar `react-markdown`, `remark-*` o `rehype-*` fuera de `src/shared/ui/markdown`

## Search

Componente base:

```tsx
import { AppSearch, SearchTriggerButton } from '@/shared/ui/search/app-search'
```

La búsqueda:

- se alimenta automáticamente desde los `manifest.tsx`
- respeta `access` y la regla de acceso de cada ruta (`allowedRoles` y `permissions`)
- usa `Ctrl + K` / `⌘ + K`
- se abre arriba en escritorio y como hoja inferior hasta 768 px de ancho
- no necesita un registro manual extra

Para que una ruta aparezca bien en search:

- definir un `title` claro
- añadir `description`
- declarar `navigation` con `section` e `icon` cuando aplica

La búsqueda está pensada como infraestructura del framework. No usar `cmdk` ni `match-sorter` directamente en features.
