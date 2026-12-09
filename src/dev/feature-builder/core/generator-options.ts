import { z } from 'zod'
import { nbasePermissions } from '../../../../shared/generated/nbase-permissions'

// Módulo puro (sin alias `@/`): lo usan los scripts de generación, el plugin de Vite y el editor de features.

const kebabPattern = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/

const nameSchema = z.string().max(60).regex(kebabPattern, 'Usa kebab-case: minúsculas, números y guiones, empezando por una letra.')
const textSchema = (max: number) => z.string().trim().min(1, 'Completa este campo.').max(max)
const routeSchema = z
  .string()
  .max(160)
  .regex(/^\/[^\s#]*$/, 'La ruta debe empezar con / y no puede tener espacios ni #.')
const rolesSchema = z.array(z.string().regex(/^[a-zA-Z][a-zA-Z0-9]*$/)).max(20)
const permissionsSchema = z.array(z.enum(nbasePermissions)).max(20)

export const routeAccessValues = ['public', 'guest', 'protected'] as const
export const routeShellValues = ['none', 'workspace', 'settings'] as const
export const actionAccessValues = ['public', 'protected'] as const
export const modalSizeValues = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', 'cover', 'full'] as const
export const modalPresentationValues = ['drawer', 'modal'] as const
export const modalPlacementValues = ['auto', 'top', 'center', 'bottom'] as const
export const modalBackdropValues = ['opaque', 'blur', 'transparent'] as const

const navigationSchema = z.object({
  /** Ruta dentro de appIcons, por ejemplo `page.docs`. */
  icon: z.string().max(80).optional(),
  order: z.number().int().min(0).max(100_000),
  section: textSchema(60),
})

/** Endpoint del contrato de NBase, sin el prefijo de la API: `GET /roles/{id}`. */
const endpointKeySchema = z
  .string()
  .max(200)
  .regex(/^(GET|POST|PUT|PATCH|DELETE) \/\S*$/, 'Elige un endpoint del contrato.')

export const actionOptionsSchema = z
  .object({
    access: z.enum(actionAccessValues),
    /** Con un endpoint, la action llama al backend con sus tipos; sin él, devuelve datos de ejemplo. */
    endpoint: endpointKeySchema.optional(),
    name: nameSchema,
    permissions: permissionsSchema,
    roles: rolesSchema,
  })
  .refine(options => options.access === 'protected' || (options.roles.length === 0 && options.permissions.length === 0), {
    message: 'Los roles y permisos solo aplican a actions protegidas.',
    path: ['roles'],
  })
  .refine(options => !options.endpoint || options.access === 'protected', {
    message: 'Una action que llama al backend usa el token de la sesión: debe ser protegida.',
    path: ['access'],
  })

export const modalOptionsSchema = z.object({
  backdrop: z.enum(modalBackdropValues),
  name: nameSchema,
  /** `placement` solo aplica al modal; el drawer se abre a la derecha. */
  placement: z.enum(modalPlacementValues),
  // Los bloques guardados antes de existir la opción se generan como drawer, el valor por defecto del host.
  presentation: z.enum(modalPresentationValues).default('drawer'),
  size: z.enum(modalSizeValues),
  title: textSchema(120),
})

const identifierSchema = z.string().regex(/^[A-Za-z_$][\w$]*$/)

export const tableOptionsSchema = z.object({
  /** Action de la feature que llama a un listado paginado de NBase. Sin ella, la tabla usa datos de ejemplo. */
  action: identifierSchema.optional(),
  /** Campos de la fila que muestra la tabla con `action`. Vacío: los tres primeros. */
  columns: z.array(identifierSchema).max(12).default([]),
  name: nameSchema,
  title: textSchema(120),
})

export const resourceOptionsSchema = z.object({
  access: z.enum(actionAccessValues),
  actionName: nameSchema,
  modalName: nameSchema,
  name: nameSchema,
  tableName: nameSchema,
  title: textSchema(120),
})

export const pageOptionsSchema = z
  .object({
    access: z.enum(routeAccessValues).optional(),
    description: textSchema(240),
    name: nameSchema,
    navigation: navigationSchema.nullable(),
    noIndex: z.boolean(),
    permissions: permissionsSchema,
    roles: rolesSchema,
    route: routeSchema,
    shell: z.enum(routeShellValues).optional(),
    title: textSchema(120),
  })
  .refine(options => !(options.navigation && options.shell === 'none'), {
    message: 'Una página sin shell no puede tener navegación.',
    path: ['navigation'],
  })

const crudPageSchema = z.object({
  description: textSchema(240),
  navigation: navigationSchema.nullable(),
  route: routeSchema,
  title: textSchema(120),
})

export const crudOptionsSchema = z.object({
  /** Con un arreglo vacío, el generador usa los tres primeros campos de la fila del listado. */
  columns: z.array(identifierSchema).max(12),
  endpoint: routeSchema,
  form: z.object({
    create: z.boolean(),
    name: nameSchema,
    optionsProvider: z
      .string()
      .trim()
      .max(160)
      .regex(/^lib\/(?:[\w-]+\/)*[\w-]+\.ts$/, 'Indica un archivo TypeScript de la feature, por ejemplo lib/product-options.ts.')
      .optional(),
  }),
  /** Para crear, editar, activar y eliminar. Vacío: se exigen los mismos `permissions` que para consultar. */
  managePermissions: permissionsSchema,
  name: nameSchema,
  page: crudPageSchema.nullable(),
  permissions: permissionsSchema,
  roles: rolesSchema,
  title: textSchema(120),
})

export const featureOptionsSchema = z
  .object({
    access: z.enum(routeAccessValues),
    action: z.object({ access: z.enum(routeAccessValues), name: nameSchema }).nullable(),
    name: nameSchema,
    navigation: navigationSchema.nullable(),
    resource: z.object({ access: z.enum(routeAccessValues), name: nameSchema, title: textSchema(120) }).nullable(),
    permissions: permissionsSchema,
    roles: rolesSchema,
    route: routeSchema,
    shell: z.enum(routeShellValues),
    title: textSchema(120),
  })
  .refine(options => !(options.navigation && options.shell === 'none'), {
    message: 'Una feature sin shell no puede tener navegación.',
    path: ['navigation'],
  })

export type ActionOptions = z.infer<typeof actionOptionsSchema>
export type ModalOptions = z.infer<typeof modalOptionsSchema>
export type TableOptions = z.infer<typeof tableOptionsSchema>
export type ResourceOptions = z.infer<typeof resourceOptionsSchema>
export type PageOptions = z.infer<typeof pageOptionsSchema>
export type CrudOptions = z.infer<typeof crudOptionsSchema>
export type FeatureOptions = z.infer<typeof featureOptionsSchema>

const blockId = z.string().min(1).max(64)

export const generatorBlockSchema = z.discriminatedUnion('kind', [
  z.object({ id: blockId, kind: z.literal('page'), options: pageOptionsSchema }),
  z.object({ id: blockId, kind: z.literal('crud'), options: crudOptionsSchema }),
  z.object({ id: blockId, kind: z.literal('resource'), options: resourceOptionsSchema }),
  z.object({ id: blockId, kind: z.literal('action'), options: actionOptionsSchema }),
  z.object({ id: blockId, kind: z.literal('modal'), options: modalOptionsSchema }),
  z.object({ id: blockId, kind: z.literal('table'), options: tableOptionsSchema }),
])

export const generationRequestSchema = z
  .object({
    blocks: z.array(generatorBlockSchema).max(30),
    feature: featureOptionsSchema.nullable(),
    target: nameSchema,
  })
  .refine(request => !request.feature || request.feature.name === request.target, {
    message: 'La feature nueva y el destino deben coincidir.',
    path: ['target'],
  })
  .refine(request => request.feature || request.blocks.length > 0, {
    message: 'Agrega al menos un bloque.',
    path: ['blocks'],
  })

export type GeneratorBlock = z.infer<typeof generatorBlockSchema>
export type GeneratorBlockKind = GeneratorBlock['kind']
export type GenerationRequest = z.infer<typeof generationRequestSchema>

export type FeatureSummary = {
  access: string | null
  components: number
  forms: Array<{
    fields: Array<{ kind: string; label: string; name: string }>
    generated: boolean
    name: string
    optionFields: string[]
    title: string
  }>
  modals: number
  name: string
  pages: number
  route: string | null
  shell: string | null
  title: string | null
}

export type NbaseEndpointOption = {
  key: string
  /** Columnas de la fila, si es un listado paginado que una tabla puede mostrar. */
  listColumns?: Array<{ label: string; name: string }>
  summary: string
  used: boolean
}

/** Action de una feature que llama directamente a un listado paginado de NBase. */
type ListActionOption = {
  endpoint: string
  feature: string
  key: string
}

export type NbaseCrudResourceOption = {
  activation: { filter: boolean; toggle: boolean } | null
  columns: Array<{ label: string; name: string }>
  create: boolean
  formOptionFields: string[]
  path: string
  remove: boolean
  update: boolean
}

export type FeatureBuilderProject = {
  /** Claves de las actions de todas las features: una action nueva no puede repetirlas. */
  actionKeys: string[]
  crudResources: NbaseCrudResourceOption[]
  endpoints: NbaseEndpointOption[]
  features: FeatureSummary[]
  listActions: ListActionOption[]
  sections: string[]
}
