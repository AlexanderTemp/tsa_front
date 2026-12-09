# Preferencias de usuario

Las preferencias se guardan por cuenta en el backend: cada usuario conserva las suyas en cualquier equipo, y en un equipo compartido cada cuenta ve las propias.

## Qué se guarda

| Preferencia | Cómo se cambia |
| --- | --- |
| Tema (familia y modo claro u oscuro) | Configuración, Apariencia, o el botón de modo claro u oscuro de la cabecera. |
| Estilo visual (Relieve, Minimal, Precisión, Escenario, Galería, Terminal, Comunidad o Estudio) | Configuración, Apariencia, o Ejemplos, Estilos. |
| Menú lateral contraído | Botón de la cabecera. |
| Etiquetas | Botón de etiqueta de la opción en el menú lateral (visible al pasar el puntero o con el foco). |
| Columnas visibles y su orden en cada tabla | Botón **Columnas** de la tabla (ver [Tablas](./tablas.md#columnas-visibles-y-orden)). |

Las notificaciones también son por cuenta (ver [Notificaciones](./notificaciones.md)).

## Etiquetas

Las etiquetas agrupan las opciones que el usuario usa a menudo; una etiqueta como "Diario" cumple el papel de favoritos.

- Cada etiqueta forma su propia categoría al principio del menú lateral y de la pantalla de inicio, en orden alfabético. "Diario" y "diario" cuentan como la misma etiqueta.
- Una opción etiquetada sigue apareciendo también en su sección.
- La búsqueda global (`Ctrl K` / `⌘K`) muestra las etiquetas del usuario debajo del campo de búsqueda: al elegir una, los resultados se limitan a sus opciones y el texto busca dentro de ellas. Escribir el nombre de una etiqueta también encuentra sus opciones.
- Cada opción admite hasta 5 etiquetas de hasta 24 caracteres.
- Si una opción guardada deja de estar disponible (cambio de rol, página eliminada), no se muestra.

## Almacenamiento

Las preferencias se guardan en el backend (`GET` y `PUT /users/me/preferences`, mediante las server actions `preferences.load` y `preferences.save`) y en el `localStorage` del navegador, en la clave `app_preferences_v1:<id de la cuenta>`, que funciona como caché inmediata y respaldo sin conexión.

- **Al ingresar**: se aplican las del navegador sin esperar la red y luego se reemplazan por las del backend.
- **Al cambiar algo**: se guarda en el navegador al instante y en el backend un segundo después; los cambios seguidos se envían juntos.
- **Cambio sin confirmar**: si el backend no lo recibió (sin conexión, pestaña cerrada antes del envío), la clave `app_preferences_pending_v1:<id>` lo marca y el próximo ingreso lo sube en lugar de bajar la versión del backend.
- **Primer ingreso de una cuenta**: el backend todavía no tiene preferencias, así que se suben las del navegador; la apariencia toma la del navegador (`app_theme_v3` y `app_visual_style_v1`).
- **Sin sesión** (pantalla de inicio de sesión): se usa la última apariencia del navegador.
- **Cierre de sesión**: la apariencia se mantiene; las etiquetas se ocultan hasta el próximo ingreso de la cuenta.
- **Otras pestañas**: los cambios hechos en una pestaña se aplican en las demás.

Al leerlas, del backend o del navegador, se valida cada campo por separado: un valor corrupto vuelve al valor por defecto sin descartar el resto. El backend solo exige un objeto de hasta 16 KB; la estructura la define el store del frontend.

### Límites

- Si dos equipos cambian las preferencias de la misma cuenta a la vez, se conserva el último guardado.
- Con `VITE_SKIP_AUTH=true` no hay sesión en el backend: las preferencias quedan solo en el navegador.

## Código

| Archivo | Responsabilidad |
| --- | --- |
| `src/shared/stores/preferences.store.ts` | Preferencias de la cuenta, validación y acciones (`setTags`, `setTheme`, etc.). |
| `src/shared/lib/preferences-sync.ts` | Carga las preferencias al cambiar la cuenta de la sesión, las sincroniza con el backend y las aplica al tema, al estilo y al menú. |
| `server/services/preferences/preferences.service.ts` | Lectura y guardado en el backend. |
| `src/app/navigation/sidebar-categories.ts` | Arma las categorías del menú lateral con las etiquetas. |
| `src/features/settings/modals/navigation-tags.modal.tsx` | Modal para editar las etiquetas de una opción. |
| `src/features/settings/components/navigation-tags-form.tsx` | Formulario del modal. Está escrito a mano: valida cada etiqueta y el total entre las elegidas y las nuevas, reglas que el editor de formularios no genera. |
