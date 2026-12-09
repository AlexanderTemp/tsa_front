# Administración

La feature `src/features/admin` reúne las pantallas para administrar usuarios, roles, permisos y paramétricas del backend NBase y consultar su historial de auditoría. Forma parte de la base: `bun run demo:remove` no la elimina.

| Pantalla | Ruta | Permite |
| --- | --- | --- |
| Usuarios | `/admin/users` | Buscar por nombre, correo o documento; filtrar por rol y estado; ordenar por nombre, documento o estado; crear, editar, activar, inactivar, desbloquear y eliminar cuentas. |
| Roles | `/admin/roles` | Buscar y ordenar; crear y editar roles con sus permisos; activar, inactivar y eliminar los roles que no son de sistema. |
| Permisos | `/admin/permissions` | Consultar en una matriz qué permisos otorga cada rol; marcar y desmarcar permisos de varios roles y guardarlos juntos. |
| Paramétricas | `/admin/parameters` | Buscar por código o nombre; filtrar por grupo y estado; ordenar por cualquier columna; crear, editar, activar e inactivar valores. |
| Auditoría | `/admin/audit` | Consultar el historial de inicios de sesión y cambios en cuentas, roles y paramétricas; filtrar por tipo de acción y período; ver el detalle de cada evento. |

Las pantallas aparecen en la sección "Administración" del menú.

## Requisitos

- `BACKEND_BASE_URL` apuntando al backend (ver [Seguridad y entorno](./seguridad-y-entorno.md#backend-nbase)).
- Los permisos del rol activo. Las rutas y las server actions declaran los mismos permisos que el backend valida en cada operación:

| Pantalla | Consultar | Crear, editar y cambiar estado |
| --- | --- | --- |
| Usuarios | `users:read` | `users:read` y `users:manage` |
| Roles | `roles:read` | `roles:manage` |
| Permisos | `roles:read` | `roles:manage` |
| Paramétricas | `parameters:manage` | `parameters:manage` |
| Auditoría | `audit:read` | — |

Sin el permiso de gestión, la pantalla se muestra en modo consulta: sin el botón de alta ni el menú de cada fila. Un rol con permisos parciales (por ejemplo `TECNICO`, con `users:read` y `parameters:manage`) ve Usuarios en modo consulta y Paramétricas completa. Sin `roles:read`, el filtro por rol de Usuarios queda vacío.

## Reglas del backend que la interfaz refleja

- **Usuarios**
  - La contraseña es opcional al crear: sin ella, la cuenta ingresa solo con Ciudadanía Digital y se vincula por tipo y número de documento en su primer ingreso.
  - El tipo y el número de documento se envían juntos. Los tipos se leen de la paramétrica `DOCUMENT_TYPE`.
  - En una cuenta vinculada a Ciudadanía Digital, los nombres, la fecha de nacimiento y el teléfono no se editan, porque se sincronizan desde allí.
  - Al guardar, los datos y los roles modificados se envían juntos; los roles se reemplazan solo si cambiaron. Solo se asignan roles activos. El backend exige `users:manage` para cambiar roles, también en la cuenta propia, y conserva al último administrador activo.
  - La cuenta en uso no se inactiva ni se elimina desde la tabla. El backend impide quitar el último administrador activo (`409`).
  - La eliminación es lógica: la cuenta deja de existir para el sistema y no se puede restaurar desde la aplicación. Para suspender el acceso de forma temporal, inactivar la cuenta.
- **Roles**
  - El código no cambia después de crear el rol.
  - `ADMINISTRADOR` tiene siempre todos los permisos, y su lista no se edita.
  - Los roles de sistema (`ADMINISTRADOR`, `USUARIO`) no se inactivan ni eliminan.
  - Un rol asignado a cuentas no se elimina (`409`).
- **Permisos**
  - El catálogo de permisos lo define el backend en su código: la interfaz los asigna a los roles, pero no los crea ni los elimina. Un permiso nuevo aparece en la matriz cuando el backend lo agrega al catálogo.
  - La columna `ADMINISTRADOR` se muestra completa y bloqueada.
  - Al guardar, cada rol modificado se envía en su propia petición. Si alguna falla, sus cambios quedan pendientes en la matriz y el error se muestra con el nombre del rol; los demás roles quedan guardados.
- **Paramétricas**
  - El grupo y el código no cambian después de crear el valor. El par grupo y código es único.
  - No se eliminan: se inactivan para conservar las referencias.

Los mensajes de error del backend (duplicados, reglas de negocio, validación) se muestran en el formulario o en un toast tal como llegan.

## Arquitectura

| Ubicación | Responsabilidad |
| --- | --- |
| `src/features/admin/pages` | Pantallas: cada una renderiza su tabla; la de permisos, la matriz. |
| `src/features/admin/components/*-table.tsx` | Tablas de usuarios, roles, paramétricas y auditoría, con su barra de búsqueda, filtros y acciones por fila. |
| `src/features/admin/lib` | Server actions del cliente y los cambios pendientes de la matriz de permisos (`permission-matrix.ts`). |
| `src/features/admin/forms` | Specs de los formularios de usuarios, roles y paramétricas para el [Editor de formularios](./editor-de-formularios.md). |
| `src/features/admin/components/*-form.tsx` | Formularios generados desde esos specs. |
| `src/features/admin/modals` | Modales de alta y edición: pasan a cada formulario el registro, las opciones del backend, los campos que no se cambian al editar y la action. |
| `shared/schemas/admin` | Schemas generados de los formularios (`*-form.schema.ts`), de las entradas de las actions y de las respuestas del backend. |
| `shared/contracts/admin.contracts.ts` | Contratos de las server actions `admin.*`. |
| `server/services/admin` | Llamadas al backend. `nbaseRequest` (`server/utils/nbase-client.ts`) agrega el token, valida la respuesta con Zod y traduce los errores. Los cuerpos y las respuestas se tipan con el contrato del backend (ver [Contrato con el backend NBase](./contrato-backend.md)). |
| `server/actions/admin/admin.actions.ts` | Server actions; devuelven los errores del backend con su mensaje y código. |

Correspondencias con la API del backend:

- Las tablas de usuarios y paramétricas paginan, filtran y ordenan en el backend (`page`, `limit` con un máximo de 100, `search`, `sort` y los filtros). Cada servicio relaciona las columnas ordenables con los campos de `sort` del backend, tipados con `NbaseSortField`: si el backend deja de admitir un campo, `tsc` lo señala al regenerar el contrato.
- El historial de auditoría admite paginación numerada y por cursor (`pagination=cursor`, con `page` ausente o `1`); todas las respuestas incluyen `nextCursor`, que es `null` en modo numerado y al final del recorrido por cursor. La continuación envía ese valor como `cursor`. Los eventos se ordenan del más reciente al más antiguo, desempatados por `id`. La tabla no admite búsqueda por texto ni orden, oculta el buscador (`isSearchable={false}`) y carga la página siguiente al llegar al final ([carga continua](./tablas.md#carga-continua)). Con un período seleccionado, el parámetro `from` se fija al elegirlo o cambiar la acción. Al pulsar **Actualizar**, `from` se recalcula y la consulta comienza en la primera página; ese valor se conserva durante las páginas de la consulta.
- El backend devuelve todos los roles sin paginar: la búsqueda, el orden y la paginación de esa tabla se resuelven en el servidor del frontend.
- La matriz de permisos se carga con una sola action (`admin.loadPermissionMatrix`), que consulta `GET /roles` y `GET /roles/permissions` en paralelo. Cada rol se guarda con `admin.setRolePermissions`, que envía solo `permissions` en `PATCH /roles/{id}`, sin el nombre ni la descripción.
