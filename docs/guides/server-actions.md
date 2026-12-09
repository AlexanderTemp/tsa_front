# Server actions manuales

Las actions pueden definirse sin generadores cuando la operación es pequeña o no corresponde a un endpoint de NBase. El contrato compartido define acceso, entrada y respuesta; el BFF valida y ejecuta el handler; el cliente usa el nombre del contrato para inferir los tipos.

## Contrato y registro

Crear un grupo en `shared/contracts/<feature>.contracts.ts`. El tipo de respuesta es obligatorio y debe ser un objeto. Para recibir datos, definir `inputSchema`: el cliente acepta `z.input` y el handler recibe `z.output`. Las actions sin schema reciben `undefined`; el wrapper descarta el cuerpo recibido.

```ts
import { z } from 'zod'
import type { AdminUserRow } from '../schemas/admin/users.schema'
import { defineProtectedActionContract } from '../core/action-contract'

const periodSchema = z.object({
  year: z.number().int().min(2000).max(2100),
  month: z.number().int().min(1).max(12),
})
const userIdSchema = z.object({ id: z.uuid() })

const reportContracts = {
  isPeriodOpen: defineProtectedActionContract<{ open: boolean }>()({
    name: 'reports.isPeriodOpen',
    inputSchema: periodSchema,
  }),
  lookupUser: defineProtectedActionContract<{ data: AdminUserRow }>()({
    name: 'reports.lookupUser',
    inputSchema: userIdSchema,
    permissions: ['users:read'],
  }),
} as const

export { reportContracts }
export default reportContracts
```

El nombre literal se infiere del contrato. Definir el schema en el contrato si no se reutiliza; compartirlo desde `shared/schemas/` si lo necesitan otras capas. `permissions` y `allowedRoles` son reglas de acceso del servidor: declarar las que correspondan al catálogo real y omitirlas cuando la operación no requiera una regla específica. Para una operación pública, usar `definePublicActionContract<Respuesta>()({ name, inputSchema? })` y envolver el handler con `publicAction`; su firma es `(input, request)`.

## Verificación local

El grupo de servidor exporta un objeto por nombre completo. `protectedAction` conserva la firma `(input, token, request, user)` y verifica la sesión y los permisos antes de ejecutar el handler.

```ts
import { reportContracts } from '../../../shared/contracts/reports.contracts'
import { protectedAction } from '../../utils/server-action.utils'

const isPeriodOpen = protectedAction(reportContracts.isPeriodOpen, async input => {
  // Regla ilustrativa: el período permanece abierto hasta el día 10 del mes siguiente.
  const deadline = new Date(input.year, input.month, 10)
  return { status: 'success' as const, open: Date.now() <= deadline.getTime() }
})

const reportActions = { [reportContracts.isPeriodOpen.name]: isPeriodOpen }
export default reportActions
```

En la feature cliente, `createServerAction` infiere la entrada y el resultado por el nombre:

```ts
import { createServerAction } from '@/shared/lib/client-action'

export const isPeriodOpen = createServerAction('reports.isPeriodOpen')
```

Usar `definePublicActionContract` y `publicAction` solo para operaciones realmente públicas, sin datos ni efectos que requieran identidad o permisos. Una action protegida valida la sesión con NBase, con posibilidad de usar la caché de sesión, incluso si su handler solo aplica una regla local. Considerar esta dependencia al elegir el límite del servicio.

## Microservicio distinto de NBase

La llamada externa permanece en el handler o en un helper del servidor. La URL se configura en una variable disponible solo en el servidor. Aplicar timeout y validar la respuesta antes de exponerla al cliente.

```ts
import { z } from 'zod'
import { reportContracts } from '../../../shared/contracts/reports.contracts'
import { protectedAction } from '../../utils/server-action.utils'

const serviceResponse = z.object({ open: z.boolean() })

const isPeriodOpen = protectedAction(reportContracts.isPeriodOpen, async input => {
  const baseUrl = process.env.REPORTS_SERVICE_URL
  if (!baseUrl) throw new Error('Falta configurar REPORTS_SERVICE_URL')

  const url = new URL('/period-status', baseUrl)
  url.searchParams.set('year', String(input.year))
  url.searchParams.set('month', String(input.month))
  const response = await fetch(url, { signal: AbortSignal.timeout(5_000) })
  if (!response.ok) return { status: 'error' as const, code: 502, message: 'El servicio de períodos no respondió correctamente.' }

  const parsed = serviceResponse.safeParse(await response.json())
  if (!parsed.success) return { status: 'error' as const, code: 502, message: 'El servicio de períodos devolvió una respuesta inválida.' }
  return { status: 'success' as const, open: parsed.data.open }
})

export default { [reportContracts.isPeriodOpen.name]: isPeriodOpen }
```

Este flujo no requiere `nbaseRequest` ni tipos de NBase. Configurar `REPORTS_SERVICE_URL` solo en el servidor.

## NBase

El contrato `reports.lookupUser` del primer ejemplo permite consultar un usuario con `GET /users/{id}`. La integración valida la respuesta con `UserResponseDto` y `adminUserSchema`. Mantener la ruta literal y pasar sus valores en `params`.

```ts
import { reportContracts } from '../../../shared/contracts/reports.contracts'
import { adminUserSchema } from '../../../shared/schemas/admin/users.schema'
import { nbaseResponse } from '../../utils/nbase-api'
import { nbaseRequest, toActionResult } from '../../utils/nbase-client'
import { protectedAction } from '../../utils/server-action.utils'

const userResponse = nbaseResponse('UserResponseDto', adminUserSchema)

export const lookupUser = protectedAction(reportContracts.lookupUser, async (input, token) => {
  const result = await nbaseRequest(
    token,
    {
      method: 'GET',
      path: '/users/{id}',
      params: { id: input.id },
    },
    userResponse
  )

  return toActionResult(result, 'Usuario consultado.')
})
```

El contrato `reports.lookupUser` declara `users:read`; `protectedAction` comprueba esa autorización antes de llamar a NBase. Añadir `[reportContracts.lookupUser.name]: lookupUser` al mapa exportado por defecto desde `server/actions/reports/reports.actions.ts`, conservando las demás entradas. En mutaciones, tipar el cuerpo con `satisfies NbaseSchema<'Dto'>` usando el DTO real del endpoint.

## Respuestas de archivo

Para una descarga protegida, declarar `ActionFile` como respuesta del contrato e indicar `responseType: 'file'`. El contrato conserva el esquema de entrada y la regla de acceso habituales:

```ts
import { z } from 'zod'
import { defineProtectedActionContract } from '../core/action-contract'
import type { ActionFile } from '../core/types/action.types'

const exportRowsSchema = z.object({ year: z.number().int().min(2000).max(2100) })

export const reportContracts = {
  exportRows: defineProtectedActionContract<ActionFile>()({
    name: 'reports.exportRows',
    inputSchema: exportRowsSchema,
    permissions: ['users:read'],
    responseType: 'file',
  }),
} as const

export default reportContracts
```

El handler devuelve un `Blob` y un nombre de archivo. Este ejemplo genera CSV pequeño en memoria:

```ts
import { reportContracts } from '../../../shared/contracts/reports.contracts'
import { protectedAction } from '../../utils/server-action.utils'

const exportRows = protectedAction(reportContracts.exportRows, async input => {
  const content = `year,total\n${input.year},12\n`
  return {
    status: 'success' as const,
    file: new Blob([content], { type: 'text/csv;charset=utf-8' }),
    fileName: `records-${input.year}.csv`,
  }
})

export default { [reportContracts.exportRows.name]: exportRows }
```

En el cliente, el nombre literal del contrato infiere la respuesta:

```ts
import { createServerAction } from '@/shared/lib/client-action'

export const exportRowsAction = createServerAction('reports.exportRows')

const result = await exportRowsAction({ year: 2026 })
if (result.status === 'success') {
  const url = URL.createObjectURL(result.file)
  const link = document.createElement('a')
  link.href = url
  link.download = result.fileName
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
```

Ejecutar `bun run generate:codegen` después de registrar el contrato y su handler. `createServerAction` envía la petición POST con la firma configurada y las cookies de sesión; `protectedAction` comprueba la sesión y los permisos antes de devolver el binario con `Content-Disposition`. Los errores conservan su respuesta JSON y el manejo habitual de sesión ante un `401`. El nombre del archivo se normaliza antes de incluirlo en la cabecera.

Las actions de archivo se invocan desde la lógica de descarga; no aparecen como acciones de envío en el editor de formularios.

El BFF y el navegador materializan el contenido en un `Blob`, por lo que este patrón es apropiado para archivos pequeños o medianos. Para archivos grandes, usar un endpoint de descarga con streaming dedicado.

## Registro automático

`bun run generate:codegen` descubre los archivos `*.contracts.ts` y `*.actions.ts` y reúne sus grupos exportados por defecto. El registro de contratos detecta nombres de contrato duplicados; el registro de servidor combina los grupos de handlers en un mapa indexado por el nombre completo del contrato. `bun run dev` ejecuta el codegen en modo watch para actualizar esos registros al crear o modificar los archivos.
