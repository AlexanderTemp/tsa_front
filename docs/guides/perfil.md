# Perfil

La feature `src/features/profile` muestra en `/profile` la portada, los datos y los roles de la cuenta autenticada y su actividad. Se abre desde el menú lateral, debajo de la pantalla de inicio, con **Ver mi perfil** en el menú de usuario y con **Mi perfil** en el panel de Inicio. Los datos se editan en **Configuración › Mi cuenta**.

Requiere una versión de NBase con `GET /users/me/activity` y los endpoints de portada (`PUT` y `DELETE /users/me/cover`, `GET /users/:id/cover`). Con `VITE_SKIP_AUTH=true` la pantalla indica que el perfil no está disponible.

## Portada

- Se sube con la server action `account.setCover` y se quita con `account.removeCover`. Las mismas reglas que la foto: JPEG, PNG o WebP de hasta 5 MB, con validación de tipo, tamaño y firma del archivo en el BFF. El backend la recorta a 1500 × 500 en WebP.
- `/api/users/:id/cover` la sirve con el access token de la cookie; el backend decide el acceso (la propia o cualquiera con `users:read`).
- `ProfileCover` (`src/shared/ui/profile-cover.tsx`) la muestra. Sin portada, o si no carga, dibuja un fondo con los colores del tema, distinto en cada estilo visual.

## Actividad

La server action `account.loadActivity` lee `GET /users/me/activity` de a 20 eventos. El backend devuelve los eventos de auditoría que realizó la cuenta y los que la afectan, como un cambio de roles o un intento fallido de inicio de sesión, sin los cierres de sesión y sin exigir `audit:read`. La IP y el navegador solo llegan en las acciones propias y en las que ocurrieron sin sesión.

La lista agrupa los eventos por día, tiene altura máxima con desplazamiento propio y carga la página siguiente (20 eventos) al acercarse al final. Está virtualizada (`GridList` con `Virtualizer` y `ListLayout`): solo monta los eventos visibles, aunque se hayan cargado muchas páginas. Cada evento muestra una frase, el detalle (campos modificados o roles asignados), la hora, el navegador y la IP. Los cambios que otra persona hizo en la cuenta llevan su nombre y sus iniciales.

| Archivo | Contenido |
| --- | --- |
| `src/features/profile/lib/activity-format.ts` | Frase, ícono y tono de cada acción, nombres de los campos y resumen del User-Agent. |
| `src/features/profile/lib/activity-cache.ts` | Clave de la caché de SWR y `refreshActivity()`, que vuelve a leer la lista después de una acción que la modifica. |
| `src/features/profile/components/activity-feed.tsx` | Lista agrupada por día, paginación y estados de carga, error y vacío. |

Una acción nueva del backend aparece en la actividad con su nombre de `auditActionLabels` (`shared/schemas/admin/audit.schema.ts`). Para darle una frase propia, agregar su caso en `describeActivity`.
