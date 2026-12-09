# Contrato con el backend NBase

El frontend guarda una copia del contrato OpenAPI del backend NBase con la que se escribe el código. De esa copia se generan los tipos que usan los servicios del BFF, y contra ella se comparan las versiones nuevas del backend para detectar cambios incompatibles antes de que fallen en ejecución.

| Archivo | Contenido |
| --- | --- |
| `server/generated/nbase-openapi.json` | Contrato del backend con el que se escribió el frontend (snapshot). Se versiona en git. |
| `server/generated/nbase-api.d.ts` | Tipos generados del snapshot. No se edita a mano. |
| `server/utils/nbase-api.ts` | `NbaseEndpoint`, `NbaseSchema`, `NbaseQuery` y `nbaseResponse`, para tipar las llamadas al backend. |
| `shared/generated/nbase-permissions.ts` | Catálogo de permisos del backend (`NbasePermission`), para declarar accesos en rutas y contratos. |

## Origen del contrato

El backend publica el contrato en `/docs-json` cuando `SWAGGER_ENABLED` está activo, lo que ocurre por defecto fuera de producción. Los comandos lo leen de `NBASE_OPENAPI_URL` o, si no está definida, de `/docs-json` en el origen de `BACKEND_BASE_URL`. Con `--from` se indica otra URL o un archivo: el backend genera el archivo sin levantar el servidor con `bun run openapi:export`.

## Tipar las llamadas

- **El endpoint**: `nbaseRequest`, `backendRequest` y `backendFetch` reciben la ruta tal como figura en el contrato, sin el prefijo `/api/v1` que ya incluye `BACKEND_BASE_URL`, y los parámetros de ruta por separado. TypeScript rechaza una ruta que no existe, un método que la ruta no define o un parámetro que falta. Los valores se codifican al armar la URL.

  ```ts
  nbaseRequest(token, { method: 'PATCH', path: '/users/{id}', params: { id }, body }, userResponse)
  ```

  La ruta se escribe siempre literal, sin armarla con funciones ni variables.

- **Lo que se envía**: el cuerpo se declara con `satisfies NbaseSchema<'<NombreDelDto>'>`. TypeScript rechaza un campo que el backend no acepta, un campo obligatorio que falta o un tipo distinto.

  ```ts
  body: {
    email: input.email,
    roleIds: input.roleIds,
  } satisfies NbaseSchema<'CreateUserDto'>,
  ```

- **Lo que se recibe**: el esquema zod que valida la respuesta se vincula al DTO con `nbaseResponse`. Si el contrato cambia y el esquema deja de aceptar la respuesta, `tsc` marca esa línea.

  ```ts
  const userResponse = nbaseResponse('UserResponseDto', adminUserSchema)
  ```

El esquema zod puede validar solo los campos que el frontend usa: un campo adicional en la respuesta no rompe la verificación.

## Generar código desde el contrato

- **Actions**: `generate:action --endpoint "GET /roles/{id}"`, o el bloque Action del generador de features, crea una action con la entrada, el cuerpo y la respuesta tipados por el contrato. `--list-endpoints` muestra los endpoints disponibles, primero los que el BFF todavía no usa.
- **CRUD**: `generate:crud` acepta recursos del contrato con listado paginado y genera las operaciones de alta, edición, inactivación y eliminación que el contrato publica para el recurso. La fila de la tabla se valida con el DTO del listado y el formulario base sale del cuerpo del alta.

Ver [Crear features](./crear-feature.md#actions-desde-un-endpoint-del-backend).

## Detectar cambios del backend

- **Pantalla**: **Desarrollo › Contrato del backend** (`/__dev/contrato-backend`), disponible con `bun run dev`, compara el snapshot con el contrato actual del backend y muestra cada cambio con los endpoints que afecta. También lista los endpoints que usa el BFF con las server actions que los llaman, directamente o a través de un servicio, y las rutas de `server.ts` o los middlewares que los llaman fuera de una action; un endpoint con cambios del contrato los lista al desplegarlo, y los que tienen un cambio incompatible aparecen desplegados. La relación se obtiene del código (`scripts/_shared/nbase-usages.ts`), sin una lista que mantener.
- **Mapa de flujo**: el [Mapa de flujo](./mapa-de-flujo.md#cambios-del-contrato) hace la misma comparación y marca los endpoints con cambios incompatibles y los formularios y tablas que los usan.
- **Terminal o CI**: `bun run check:nbase-contract [--from <url|archivo>]` hace la misma comparación y termina con código 1 si hay cambios incompatibles. Requiere acceso al backend o al archivo exportado, por lo que no forma parte de `lint` ni de `build`.

| Incompatible | Compatible |
| --- | --- |
| Endpoint eliminado. | Endpoint nuevo. |
| Campo o parámetro obligatorio nuevo en la petición. | Campo o parámetro opcional nuevo. |
| Campo o parámetro que el backend deja de aceptar: rechaza la petición si se envía. | Campo nuevo en la respuesta. |
| Campo que la respuesta deja de incluir o que puede faltar. | Restricción relajada (longitud, patrón, valores). |
| Tipo distinto, `null` nuevo en la respuesta o eliminado en la petición. | Código de éxito distinto (`200` por `201`). |
| Valor de enum nuevo en la respuesta o eliminado en la petición. | |
| Longitud máxima menor, mínima mayor o patrón distinto en la petición. | Regla de validación eliminada en la petición. |
| Regla nueva o distinta en la petición que el verificador no interpreta, como `multipleOf`. | Regla que el verificador no interpreta, nueva o distinta en la respuesta. |

Los mensajes describen la restricción que cambió y, cuando corresponde, muestran el valor anterior; por ejemplo, «La longitud máxima ahora es 60 (antes 64).». Una regla que el verificador no interpreta se informa de forma genérica, con su nombre y sus valores, y en la petición cuenta como incompatible por precaución: hay que revisar si el frontend la cumple. Las claves que solo documentan el campo (`title`, `description`, `example`, `examples`, `default`, `deprecated`, `externalDocs` y las extensiones `x-`) no se comparan.

Un cambio en un DTO compartido aparece una sola vez, con la lista de endpoints que lo usan.

La comparación cubre solo los endpoints que llama el BFF: un cambio incompatible en un endpoint que el frontend no usa no hace fallar la verificación. La lista sale del código, no de un archivo que haya que mantener: `scripts/_shared/nbase-operations.ts` recorre `server/` y toma el `method` y el `path` literales de cada llamada a `nbaseRequest`, `backendRequest` y `backendFetch`. Una llamada nueva entra en la verificación al escribirla, y una que se elimina deja de contar. Si una llamada arma la ruta con una variable, la verificación termina con error e indica el archivo y la línea.

## Adoptar un contrato nuevo

1. Ejecutar `bun run generate:nbase-api` con el backend actualizado en ejecución (o con `--from <archivo>`).
2. Actualizar las tablas de CRUD que lista `generate:nbase-api` con **Actualizar desde el contrato**, en el [Mapa de flujo](./mapa-de-flujo.md#actualizar-una-tabla-de-crud). Esta opción ajusta la fila, el orden y las columnas a los campos que se agregan, se quitan o cambian de nombre.
3. Ejecutar `bun run check:types` y corregir las líneas que marque: cuerpos con `satisfies` y esquemas con `nbaseResponse`.
4. Ajustar los formularios que lista `generate:nbase-api`. Los tipos no llevan las reglas de cada campo, por lo que `check:types` no detecta, por ejemplo, una longitud máxima menor. El comando compara cada formulario del editor que envía a un endpoint o que usa un CRUD con el contrato guardado: obligatoriedad, longitud, rango numérico, entero, cantidad de opciones, correo, URL y patrón. En el editor de formularios, **Ajustar los campos al contrato** (pestaña **Formulario**) copia esas reglas a los campos; después se regenera el formulario. Las reglas de un formulario escrito a mano se revisan a mano.
5. Versionar el snapshot y los tipos junto con los cambios del código.

## Límites

- En producción el backend no publica el contrato, por lo que la verificación se ejecuta contra entornos de desarrollo o staging, o contra el archivo exportado.
- `check:nbase-contract` compara el backend con el snapshot, no con los formularios. La comparación de los formularios con el contrato la hacen `generate:nbase-api` y el editor de formularios. Las reglas generan avisos cuando el formulario acepta más que el backend; los tipos propios también se señalan porque no se pueden comparar por completo. Un patrón propio del formulario no se compara con el del contrato, porque no se puede determinar cuál es más estricto.
- Los parámetros de consulta se tipan solo donde se declaran con `satisfies NbaseQuery<'<ruta>'>`; en el resto, un cambio se detecta en la comparación, no en `tsc`.
