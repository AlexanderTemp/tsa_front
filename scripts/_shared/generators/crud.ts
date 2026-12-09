import { z } from 'zod'
import type { CrudOptions } from '../../../src/dev/feature-builder/core/generator-options'
import { emitComponentFile } from '../../../src/dev/form-builder/core/emit-component'
import { emitSchemaFile } from '../../../src/dev/form-builder/core/emit-schema'
import { type FormSpec, formSpecVersion, getFields, screenOptionFieldNames } from '../../../src/dev/form-builder/core/form-spec'
import { type FormNames, formOptionsModulePath, getFormNames, normalizeFormName } from '../../../src/dev/form-builder/core/naming'
import { jsxTextAttribute, stringLiteral } from '../../../src/dev/form-builder/core/source-literals'
import { formatAccessRuleLines } from '../app-roles'
import { parseFormSpec } from '../form-builder-files'
import {
  crudBodyFields,
  crudFormCompatibility,
  type NbaseBody,
  type NbaseCrudColumn,
  type NbaseCrudResource,
  readCrudResource,
} from '../nbase-endpoints'
import { toFormField } from '../nbase-form-fields'
import {
  addNamedImports,
  appendImportForIdentifier,
  appendUniqueImport,
  ensureFeatureExists,
  ensureUniqueActionName,
  insertBefore,
  parseRoles,
} from './action'
import { validateCrudOptionsProvider } from './crud-option-types'
import { GeneratorError } from './errors'
import { lowerFirst, singleQuoted, toCamelCase, toPascalCase, toSentenceCase } from './naming'
import { planPage } from './page'
import { columnLine, isSortableColumn, pickColumns } from './table'
import type { GeneratorWorkspace } from './workspace'

export const crudFormBody = (resource: NbaseCrudResource) => (resource.create ? resource.createBody : resource.updateBody)

export function createContractCrudForm(resource: NbaseCrudResource, featureDirectoryName: string, name: string): FormSpec {
  const body = crudFormBody(resource)
  const operation = `${resource.create ? 'POST' : 'PATCH'} ${resource.path}${body?.dto ? ` (${body.dto})` : ''}`
  const fields = crudBodyFields(body).map(field => ({ field, spec: toFormField(field) }))
  const missing = fields.filter(({ field, spec }) => spec === null && field.required).map(({ field }) => field.name)

  if (missing.length > 0) {
    throw new GeneratorError(
      `El formulario base no puede representar ${missing.join(', ')}, que exige ${operation}. ` +
        'Diseñar el formulario en el editor de formularios y elegirlo con --form.'
    )
  }

  const items = fields.flatMap(({ spec }) => (spec ? [spec] : []))
  if (items.length === 0) {
    throw new GeneratorError(`El cuerpo de ${operation} no tiene campos que el formulario base pueda representar.`)
  }

  return parseFormSpec({
    action: { access: 'protected', enabled: false, name: `submit-${name}`, permissions: [], roles: [] },
    feature: featureDirectoryName,
    items,
    name,
    rules: [],
    submitLabel: 'Guardar',
    title: toSentenceCase(name),
    version: formSpecVersion,
  })
}

function getNames(featureDirectoryName: string, options: CrudOptions) {
  const featureKey = toCamelCase(featureDirectoryName)
  const resourcePascal = toPascalCase(options.name)

  return {
    contractsName: `${featureKey}ActionContracts`,
    crudSchemaImport: `${featureDirectoryName}/${options.name}-crud.schema`,
    deleteActionKey: `delete${resourcePascal}`,
    deleteSchema: `delete${resourcePascal}Schema`,
    featureKey,
    featurePascal: toPascalCase(featureDirectoryName),
    groupName: `${featureKey}ServerActions`,
    loadActionKey: `load${resourcePascal}`,
    loadInput: `Load${resourcePascal}Input`,
    loadSchema: `load${resourcePascal}Schema`,
    resourceKey: toCamelCase(options.name),
    resourcePascal,
    rowSchema: `${toCamelCase(options.name)}RowSchema`,
    rowType: `${resourcePascal}Row`,
    saveActionKey: `save${resourcePascal}`,
    saveInput: `Save${resourcePascal}Input`,
    saveSchema: `save${resourcePascal}Schema`,
    setActiveActionKey: `set${resourcePascal}Active`,
    setActiveSchema: `set${resourcePascal}ActiveSchema`,
  }
}

type CrudNames = ReturnType<typeof getNames>

type CrudForm = { names: FormNames; optionsProvider?: string; schemaImport: string; spec: FormSpec }

const optionProvidersFile = 'scripts/crud-option-providers.json'
const optionProvidersSchema = z.record(
  z.string().regex(/^\/[^\s?#]+$/),
  z.object({
    catalogs: z.array(z.string().regex(/^[a-z][a-zA-Z0-9]*$/)).min(1),
    module: z.string().regex(/^src\/features\/[a-z][a-z0-9-]*\/lib\/(?:[\w-]+\/)*[\w-]+\.ts$/),
  })
)

const canSave = (resource: NbaseCrudResource) => resource.create || resource.update
const canToggleActive = (resource: NbaseCrudResource) => Boolean(resource.activation?.toggle)

function saveSchemaSource(resource: NbaseCrudResource, names: CrudNames, form: CrudForm) {
  const formSchema = form.names.schemaName
  if (!resource.update) return `/** Valores del formulario. */\nexport const ${names.saveSchema} = ${formSchema}\n`
  if (!resource.create) {
    return `/** Valores del formulario y el id del registro. */\nexport const ${names.saveSchema} = ${formSchema}.and(z.object({ id: z.string().min(1) }))\n`
  }
  return `/** Valores del formulario más el id del registro cuando se edita. */\nexport const ${names.saveSchema} = ${formSchema}.and(z.object({ id: z.string().optional() }))\n`
}

function createSchema(resource: NbaseCrudResource, names: CrudNames, form: CrudForm | null) {
  const loadSchema = resource.activation?.filter
    ? `/** Descriptor de la tabla con el filtro de estado. */\nexport const ${names.loadSchema} = createTableDescriptorSchema(z.object({ isActive: z.boolean().optional() }))\n`
    : `export const ${names.loadSchema} = createTableDescriptorSchema()\n`
  const operation = `GET ${resource.path}${resource.item.dto ? ` (\`${resource.item.dto}\`)` : ''}`

  return `import { z } from 'zod'
${resource.item.zod.includes('isValidEmail') ? "import { isValidEmail } from '../core/string-formats'\n" : ''}
import { createTableDescriptorSchema } from '../core/table.schema'
${form ? `import { ${form.names.schemaName} } from './${form.names.formName}-form.schema'\n` : ''}
/** Fila del listado de ${operation}: el BFF la valida con el contrato. */
export const ${names.rowSchema} = ${resource.item.zod}

${form ? saveSchemaSource(resource, names, form) : ''}${loadSchema}${
  canToggleActive(resource)
    ? `export const ${names.setActiveSchema} = z.object({
  id: z.string().min(1),
  isActive: z.boolean(),
})
`
    : ''
}${
  resource.remove
    ? `export const ${names.deleteSchema} = z.object({
  id: z.string().min(1),
})
`
    : ''
}
export type ${names.rowType} = z.infer<typeof ${names.rowSchema}>
${form ? `export type ${names.saveInput} = z.infer<typeof ${names.saveSchema}>\n` : ''}export type ${names.loadInput} = z.infer<typeof ${names.loadSchema}>
`
}

function contractProperties(resource: NbaseCrudResource, names: CrudNames, options: CrudOptions) {
  const property = (
    actionKey: string,
    schema: string,
    payload: string,
    permissions: CrudOptions['permissions']
  ) => `  ${actionKey}: defineProtectedActionContract<${payload}>()({
    name: '${names.featureKey}.${actionKey}',
    inputSchema: ${schema},
${formatAccessRuleLines({ permissions, roles: parseRoles(options.roles) }, '    ')}  }),
`
  const manage = managePermissionsOf(options)
  return [
    property(names.loadActionKey, names.loadSchema, `Load${names.resourcePascal}Payload`, options.permissions),
    canSave(resource) ? property(names.saveActionKey, names.saveSchema, `Save${names.resourcePascal}Payload`, manage) : '',
    canToggleActive(resource)
      ? property(names.setActiveActionKey, names.setActiveSchema, `Save${names.resourcePascal}Payload`, manage)
      : '',
    resource.remove ? property(names.deleteActionKey, names.deleteSchema, `Delete${names.resourcePascal}Payload`, manage) : '',
  ].join('')
}

function contractImports(resource: NbaseCrudResource, names: CrudNames) {
  const toggle = canToggleActive(resource)
  const schemas = [
    resource.remove && names.deleteSchema,
    names.loadSchema,
    canSave(resource) && names.saveSchema,
    toggle && names.setActiveSchema,
  ]

  return [
    `import type { ${names.rowType} } from '../schemas/${names.crudSchemaImport}'`,
    `import { ${schemas.filter(Boolean).join(', ')} } from '../schemas/${names.crudSchemaImport}'`,
  ]
}

function payloadAliases(resource: NbaseCrudResource, names: CrudNames) {
  return `type Load${names.resourcePascal}Payload = { data: TableResult<${names.rowType}> }
${canSave(resource) || canToggleActive(resource) ? `type Save${names.resourcePascal}Payload = { data: ${names.rowType} }\n` : ''}${
  resource.remove ? `type Delete${names.resourcePascal}Payload = { data: { id: string } }\n` : ''
}`
}

const managePermissionsOf = (options: CrudOptions) =>
  options.managePermissions.length > 0 ? options.managePermissions : options.permissions

function createContractsFile(resource: NbaseCrudResource, names: CrudNames, options: CrudOptions) {
  const { roles } = options

  return `import { defineProtectedActionContract } from '../core/action-contract'
${roles.length > 0 ? "import { appRoles } from '../core/roles'\n" : ''}import type { TableResult } from '../core/types/table.types'
${contractImports(resource, names).join('\n')}

${payloadAliases(resource, names)}
const ${names.contractsName} = {
${contractProperties(resource, names, options)}} as const

export { ${names.contractsName} }
export default ${names.contractsName}
`
}

function appendContracts(source: string, resource: NbaseCrudResource, names: CrudNames, options: CrudOptions) {
  const { roles } = options
  if (source.includes(`'${names.featureKey}.${names.loadActionKey}'`)) {
    throw new GeneratorError(`El CRUD "${names.resourceKey}" ya existe en contracts.`, 409)
  }

  let nextSource = appendImportForIdentifier(
    source,
    'defineProtectedActionContract',
    "import { defineProtectedActionContract } from '../core/action-contract'"
  )
  if (roles.length > 0) {
    nextSource = appendUniqueImport(nextSource, "import { appRoles } from '../core/roles'")
  }
  nextSource = appendUniqueImport(nextSource, "import type { TableResult } from '../core/types/table.types'")
  for (const statement of contractImports(resource, names)) {
    nextSource = appendUniqueImport(nextSource, statement)
  }

  nextSource = insertBefore(nextSource, `const ${names.contractsName} = {`, `\n${payloadAliases(resource, names)}\n`)

  return nextSource.replace(
    `const ${names.contractsName} = {\n`,
    `const ${names.contractsName} = {\n${contractProperties(resource, names, options)}`
  )
}

const recordParams = (resource: NbaseCrudResource) => (resource.param === 'id' ? '{ id }' : `{ ${resource.param}: id }`)

const quotedList = (values: string[]) => `[${values.map(value => `'${value}'`).join(', ')}]`

function bodyFieldsSource(constName: string, operation: string, body: NbaseBody, isUpdate: boolean) {
  const fields = crudBodyFields(body)
  const clearable = isUpdate ? fields.filter(field => field.nullable).map(field => field.name) : []

  return `/** Campos de \`${operation}\`${body.dto ? ` (\`${body.dto}\`)` : ''}. */
const ${constName}: NbaseBodyFields = { fields: ${quotedList(fields.map(field => field.name))}${
    clearable.length > 0 ? `, clearable: ${quotedList(clearable)}` : ''
  } }
`
}

function saveFunction(resource: NbaseCrudResource, names: CrudNames, form: CrudForm) {
  const payload = form.names.payloadFunctionName
  const signature = `export function save${names.resourcePascal}(token: string, input: ${names.saveInput}) {`
  const create = `nbaseRequest(token, { method: 'POST', path: '${resource.path}', body: toNbaseBody(payload, createBody) }, rowSchema)`
  const update = `nbaseRequest(token, { method: 'PATCH', path: '${resource.path}/{${resource.param}}', params: ${recordParams(resource)}, body: toNbaseBody(payload, updateBody) }, rowSchema)`

  if (!resource.update) {
    return `${signature}\n  const payload = ${payload}(input)\n  return ${create}\n}\n`
  }

  return `${signature}
  const { id, ...values } = input
  const payload = ${payload}(values)
  return ${resource.create ? `id\n    ? ${update}\n    : ${create}` : update}
}
`
}

function fetchQuery(resource: NbaseCrudResource, columns: NbaseCrudColumn[]) {
  const page = `toPageQuery(descriptor${sortFieldEntries(resource, columns).length > 0 ? ', sortFields' : ''})`
  return resource.activation?.filter ? `{ ...${page}, isActive: toQueryValue(descriptor.fetchData?.isActive) }` : page
}

function createService(resource: NbaseCrudResource, names: CrudNames, columns: NbaseCrudColumn[], form: CrudForm | null) {
  const clientImports = [
    'nbaseRequest',
    form && 'type NbaseBodyFields',
    'paginatedSchema',
    form && 'toNbaseBody',
    'toPageQuery',
    resource.activation?.filter && 'toQueryValue',
  ].filter(Boolean)
  const bodies = form
    ? [
        resource.create && resource.createBody && bodyFieldsSource('createBody', `POST ${resource.path}`, resource.createBody, false),
        resource.update &&
          resource.updateBody &&
          bodyFieldsSource('updateBody', `PATCH ${resource.path}/{${resource.param}}`, resource.updateBody, true),
      ].filter(Boolean)
    : []
  const rowSchema = resource.item.dto ? `nbaseResponse('${resource.item.dto}', ${names.rowSchema})` : names.rowSchema

  return `import type { TableResult } from '../../../shared/core/types/table.types'
import { ${[names.loadInput, names.rowType, form && names.saveInput]
    .filter(Boolean)
    .map(name => `type ${name}`)
    .join(', ')}, ${names.rowSchema} } from '../../../shared/schemas/${names.crudSchemaImport}'
${form ? `import { ${form.names.payloadFunctionName} } from '../../../shared/schemas/${form.schemaImport}'\n` : ''}${
  resource.item.dto ? "import { nbaseResponse } from '../../utils/nbase-api'\n" : ''
}import type { NbaseResult } from '../../utils/nbase-backend'
import { ${clientImports.join(', ')} } from '../../utils/nbase-client'

const rowSchema = ${rowSchema}
${sortFieldsBlock(resource, columns)}${bodies.length > 0 ? `\n${bodies.join('\n')}` : ''}
/** Listado paginado en el backend (\`page\`, \`limit\`, \`search\`, \`sort\`). */
export async function fetch${names.resourcePascal}(token: string, descriptor: ${names.loadInput}): Promise<NbaseResult<TableResult<${names.rowType}>>> {
  const result = await nbaseRequest(token, { method: 'GET', path: '${resource.path}', query: ${fetchQuery(resource, columns)} }, paginatedSchema(rowSchema))
  return result.ok ? { ok: true, value: { items: result.value.items, total: result.value.meta.total } } : result
}

${form ? saveFunction(resource, names, form) : ''}${
  canToggleActive(resource)
    ? `
export function set${names.resourcePascal}Active(token: string, id: string, isActive: boolean) {
  return nbaseRequest(token, { method: 'PATCH', path: '${resource.path}/{${resource.param}}', params: ${recordParams(resource)}, body: { isActive } }, rowSchema)
}
`
    : ''
}${
  resource.remove
    ? `
/** Eliminación lógica: el backend conserva el registro, pero deja de existir para la aplicación. */
export function delete${names.resourcePascal}(token: string, id: string) {
  return nbaseRequest(token, { method: 'DELETE', path: '${resource.path}/{${resource.param}}', params: ${recordParams(resource)} })
}
`
    : ''
}`
}

function serverActionsBlock(resource: NbaseCrudResource, options: CrudOptions, names: CrudNames) {
  const load = `const ${names.loadActionKey} = protectedAction(${names.contractsName}.${names.loadActionKey}, async (input, token) =>
  toActionResult(await fetch${names.resourcePascal}(token, input), '${singleQuoted(options.title)} cargados correctamente.')
)
`
  const save = `const ${names.saveActionKey} = protectedAction(${names.contractsName}.${names.saveActionKey}, async (input, token) =>
  toActionResult(await save${names.resourcePascal}Service(token, input), 'Registro guardado.')
)
`
  const remove = `const ${names.deleteActionKey} = protectedAction(${names.contractsName}.${names.deleteActionKey}, async (input, token) => {
  const result = await delete${names.resourcePascal}Service(token, input.id)
  return toActionResult(result.ok ? { ok: true, value: { id: input.id } } : result, 'Registro eliminado.')
})
`
  const setActive = `const ${names.setActiveActionKey} = protectedAction(${names.contractsName}.${names.setActiveActionKey}, async (input, token) =>
  toActionResult(
    await set${names.resourcePascal}ActiveService(token, input.id, input.isActive),
    input.isActive ? 'Registro activado.' : 'Registro inactivado.'
  )
)
`
  return [load, canSave(resource) && save, canToggleActive(resource) && setActive, resource.remove && remove].filter(Boolean).join('\n')
}

function serviceImport(resource: NbaseCrudResource, featureDirectoryName: string, options: CrudOptions, names: CrudNames) {
  const imported = [
    resource.remove && `delete${names.resourcePascal} as delete${names.resourcePascal}Service`,
    `fetch${names.resourcePascal}`,
    canSave(resource) && `save${names.resourcePascal} as save${names.resourcePascal}Service`,
    canToggleActive(resource) && `set${names.resourcePascal}Active as set${names.resourcePascal}ActiveService`,
  ]
  return `import { ${imported.filter(Boolean).join(', ')} } from '../../services/${featureDirectoryName}/${options.name}.service'`
}

function actionKeys(resource: NbaseCrudResource, names: CrudNames) {
  return [
    names.loadActionKey,
    canSave(resource) && names.saveActionKey,
    canToggleActive(resource) && names.setActiveActionKey,
    resource.remove && names.deleteActionKey,
  ].filter((actionKey): actionKey is string => Boolean(actionKey))
}

function registrations(resource: NbaseCrudResource, names: CrudNames) {
  return actionKeys(resource, names)
    .map(actionKey => `  [${names.contractsName}.${actionKey}.name]: ${actionKey},\n`)
    .join('')
}

function createServerActions(resource: NbaseCrudResource, featureDirectoryName: string, options: CrudOptions, names: CrudNames) {
  return `import { ${names.contractsName} } from '../../../shared/contracts/${featureDirectoryName}.contracts'
${serviceImport(resource, featureDirectoryName, options, names)}
import { toActionResult } from '../../utils/nbase-client'
import { protectedAction } from '../../utils/server-action.utils'

${serverActionsBlock(resource, options, names)}
const ${names.groupName} = {
${registrations(resource, names)}} as const

export default ${names.groupName}
`
}

function appendServerActions(
  source: string,
  resource: NbaseCrudResource,
  featureDirectoryName: string,
  options: CrudOptions,
  names: CrudNames
) {
  if (source.includes(`const ${names.loadActionKey} =`)) {
    throw new GeneratorError(`El CRUD "${options.name}" ya existe en server/actions.`, 409)
  }

  let nextSource = addNamedImports(source, {
    module: `../../../shared/contracts/${featureDirectoryName}.contracts`,
    names: [names.contractsName],
  })
  nextSource = appendUniqueImport(nextSource, serviceImport(resource, featureDirectoryName, options, names))
  nextSource = appendImportForIdentifier(nextSource, 'toActionResult', "import { toActionResult } from '../../utils/nbase-client'")
  nextSource = appendImportForIdentifier(nextSource, 'protectedAction', "import { protectedAction } from '../../utils/server-action.utils'")
  nextSource = insertBefore(nextSource, `const ${names.groupName} = {`, `\n${serverActionsBlock(resource, options, names)}\n`)

  return nextSource.replace(`const ${names.groupName} = {\n`, `const ${names.groupName} = {\n${registrations(resource, names)}`)
}

function clientActionLines(resource: NbaseCrudResource, names: CrudNames) {
  const mutation = (actionKey: string) =>
    `export const ${actionKey}Action = createTableMutationAction('${names.featureKey}.${actionKey}', ${names.loadActionKey}TableAction)\n`

  return `export const ${names.loadActionKey}TableAction = createTableFetchAction('${names.featureKey}.${names.loadActionKey}')
${actionKeys(resource, names).slice(1).map(mutation).join('')}`
}

function tableActionImports(resource: NbaseCrudResource) {
  return {
    module: '@/shared/lib/table-action',
    names: [
      'createTableFetchAction',
      ...(canSave(resource) || canToggleActive(resource) || resource.remove ? ['createTableMutationAction'] : []),
    ],
  }
}

function createClientActions(resource: NbaseCrudResource, names: CrudNames) {
  const tableImports = tableActionImports(resource)

  return `import { ${tableImports.names.join(', ')} } from '${tableImports.module}'

${clientActionLines(resource, names)}`
}

function appendClientActions(source: string, resource: NbaseCrudResource, options: CrudOptions, names: CrudNames) {
  if (
    source.includes(`export const ${names.loadActionKey}TableAction =`) ||
    source.includes(`export const ${names.loadActionKey}Action =`)
  ) {
    throw new GeneratorError(`El CRUD "${options.name}" ya existe en las actions del cliente.`, 409)
  }

  const nextSource = addNamedImports(source, tableActionImports(resource))

  return `${nextSource.trimEnd()}\n\n${clientActionLines(resource, names)}`
}

function createModal(resource: NbaseCrudResource, featureDirectoryName: string, names: CrudNames, form: CrudForm) {
  const modalName = `${names.featureKey}${names.resourcePascal}FormModal`
  const modalProps = `${names.featurePascal}${names.resourcePascal}FormModalProps`
  const openHelper = `open${names.featurePascal}${names.resourcePascal}FormModal`
  // El título del formulario nombra un registro ("Producto"); el del CRUD suele ser plural.
  const title = singleQuoted(lowerFirst(form.spec.title))
  const { componentName, formName, valuesFunctionName } = form.names
  const { optionsProvider } = form
  const { create, update } = resource
  const record = create ? 'record?' : 'record'

  const titleSource =
    create && update ? `props => (props.record ? 'Editar ${title}' : 'Agregar ${title}')` : `'${update ? 'Editar' : 'Agregar'} ${title}'`
  const editValues = optionsProvider ? '{ ...withoutNulls(record), ...formOptions.mapRecord?.(record) }' : 'withoutNulls(record)'
  const recordValues = `${valuesFunctionName}(${editValues})`
  const recordType = update ? `${names.rowType}${create ? ' | undefined' : ''}` : 'undefined'
  const modalPropsType = update ? `<${modalProps}>` : ''
  const loadOptionsSource = optionsProvider
    ? `
  const [optionsLoad, setOptionsLoad] = useState<{ options: FormOptions } | { error: string }>()
  const isLoading = optionsLoad === undefined

  useEffect(() => {
    if (!isLoading) return

    let active = true
    async function load() {
      try {
        const options = await formOptions.default(${update ? 'record' : 'undefined'})
        if (active) setOptionsLoad({ options })
      } catch (error) {
        if (active) setOptionsLoad({ error: error instanceof Error && error.message ? error.message : 'Inténtalo de nuevo.' })
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [isLoading${update ? ', record' : ''}])

  if (isLoading) return <p role="status">Cargando opciones…</p>
  if ('error' in optionsLoad) {
    return (
      <div className="grid justify-items-start gap-3">
        <FormErrorAlert state={{ status: 'error', message: optionsLoad.error }} title="No se pudieron cargar las opciones" />
        <Button onPress={() => setOptionsLoad(undefined)}>Reintentar</Button>
      </div>
    )
  }
`
    : ''
  const submitValues = update ? `{ ...values, id: ${create ? 'record?.id' : 'record.id'} }` : 'values'
  const body = `function ${names.resourcePascal}FormModalBody({ close${update ? ', props' : ''} }: FeatureModalRenderProps${modalPropsType}) {
${update ? '  const { record } = props\n\n' : ''}${loadOptionsSource}
  return (
    <${componentName}
${update ? `      defaultValues={${create ? `record ? ${recordValues} : undefined` : recordValues}}\n` : ''}      onCancel={close}
      onSubmitted={close}
${optionsProvider ? '      options={optionsLoad.options}\n' : ''}      submitAction={withSuccessToast(values => ${names.saveActionKey}Action(${submitValues}))}
    />
  )
}`
  const openFunction = update
    ? `export function ${openHelper}(props: ${modalProps}${create ? ' = {}' : ''}, options?: ModalOpenOptions) {
  return modalActions.open(${modalName}.key, props, options)
}`
    : `export function ${openHelper}(options?: ModalOpenOptions) {
  return modalActions.open(${modalName}.key, {}, options)
}`

  return `${
    update
      ? `import type { ${names.rowType} } from '@shared/schemas/${names.crudSchemaImport}'
import { ${valuesFunctionName} } from '@shared/schemas/${form.schemaImport}'
`
      : ''
  }${optionsProvider ? "import { Button } from '@heroui/react'\nimport { useEffect, useState } from 'react'\n" : ''}import { defineFeatureModal, type FeatureModalRenderProps, formModalOptions } from '@/app/modal/feature-modal'
${update ? "import { withoutNulls } from '@/shared/lib/form-record'\n" : ''}import { type ModalOpenOptions, modalActions } from '@/shared/stores/modal.store'
${optionsProvider ? "import { FormErrorAlert } from '@/shared/ui/form/form-feedback'\n" : ''}import { withSuccessToast } from '@/shared/ui/toast/app-toast'
import { ${componentName}${optionsProvider ? `, type ${componentName}Props` : ''} } from '../components/${formName}-form'
import { ${names.saveActionKey}Action } from '../lib/${featureDirectoryName}.actions'
${optionsProvider ? `import * as optionsModule from ${stringLiteral(optionsProvider)}\n` : ''}
${
  update
    ? `
export type ${modalProps} = {
  ${record}: ${names.rowType}
}
`
    : ''
}
${
  optionsProvider
    ? `type FormOptions = ${componentName}Props['options']
const formOptions: {
  default: (record: ${recordType}) => FormOptions | Promise<FormOptions>
${update ? `  mapRecord?: (record: ${names.rowType}) => Parameters<typeof ${valuesFunctionName}>[0]\n` : ''}} = optionsModule
`
    : ''
}
${body}

const ${modalName} = defineFeatureModal${modalPropsType}({
  key: '${names.featureKey}.${names.resourceKey}Form',
  title: ${titleSource},
  body: ${names.resourcePascal}FormModalBody,
  footer: null,
  options: { ...formModalOptions, size: 'lg' },
})

${openFunction}

export default ${modalName}
`
}

function sortFieldEntries(resource: NbaseCrudResource, columns: NbaseCrudColumn[]) {
  return [
    ...columns.filter(column => isSortableColumn(column, resource.sortFields)).map(column => `${column.name}: '${column.name}'`),
    ...(resource.activation && resource.sortFields.includes('isActive') ? ["status: 'isActive'"] : []),
  ]
}

function sortFieldsBlock(resource: NbaseCrudResource, columns: NbaseCrudColumn[]) {
  const entries = sortFieldEntries(resource, columns)
  if (entries.length === 0) return ''

  return `
/** Columna de la tabla → campo de \`sort\` que admite el endpoint según el contrato. */
const sortFields = { ${entries.join(', ')} }
`
}

function createTable(
  resource: NbaseCrudResource,
  featureDirectoryName: string,
  options: CrudOptions,
  names: CrudNames,
  columns: NbaseCrudColumn[],
  form: CrudForm | null
) {
  const openHelper = `open${names.featurePascal}${names.resourcePascal}FormModal`
  const [primary] = columns
  const toggle = canToggleActive(resource)
  const filter = Boolean(resource.activation?.filter)
  const usesRow = resource.remove || toggle
  const clientActions = [
    resource.remove && `${names.deleteActionKey}Action`,
    `${names.loadActionKey}TableAction`,
    toggle && `${names.setActiveActionKey}Action`,
  ].filter(Boolean)
  const menuActions = [
    toggle &&
      `{ icon: item.isActive ? appIcons.action.deactivate : appIcons.action.activate, id: 'toggle', label: item.isActive ? 'Inactivar' : 'Activar', onAction: () => confirmToggleActive(item) }`,
    resource.remove &&
      `{ icon: appIcons.action.remove, id: 'delete', isDanger: true, label: 'Eliminar', onAction: () => confirmDelete(item) }`,
  ].filter(Boolean)
  const rowActions = [
    resource.update && `            onEdit: () => ${openHelper}({ record: item }),`,
    menuActions.length > 0 && `            actions: [${menuActions.join(', ')}],`,
  ].filter(Boolean)
  const createActionValue =
    resource.create && form ? `{ label: ${stringLiteral(`Agregar ${lowerFirst(form.spec.title)}`)}, onPress: () => ${openHelper}() }` : null
  const gatesManage = options.managePermissions.length > 0 && (rowActions.length > 0 || createActionValue !== null)
  const gatesRowActions = gatesManage && rowActions.length > 0
  const statusColumn = resource.activation
    ? `\n        { type: 'status'${resource.sortFields.includes('isActive') ? ', allowsSorting: true' : ''}, isActive: item => item.isActive },`
    : ''
  const actionsColumn = gatesRowActions
    ? `
        ...(canManage
          ? [
              {
                type: 'actions' as const,
                actions: (item: ${names.rowType}) => ({
                  label: String(item.${primary.name}),
${rowActions.join('\n')}
                }),
              },
            ]
          : []),`
    : rowActions.length > 0
      ? `
        {
          type: 'actions',
          actions: item => ({
            label: String(item.${primary.name}),
${rowActions.join('\n')}
          }),
        },`
      : ''
  const imports = [
    (usesRow || gatesRowActions) && `import type { ${names.rowType} } from '@shared/schemas/${names.crudSchemaImport}'`,
    filter && "import { useState } from 'react'",
    "import { useDataTable } from '@/shared/hooks/use-data-table'",
    gatesManage && "import { useCanAccess } from '@/shared/lib/access-control'",
    filter && "import { type StatusFilter, toIsActiveFilter } from '@/shared/lib/status-filter'",
    "import { DataTable } from '@/shared/ui/data-table'",
    filter && "import { StatusFilterSelect } from '@/shared/ui/data-table-filters'",
    usesRow && "import { appIcons } from '@/shared/ui/icon/catalog'",
    usesRow && "import { appToast } from '@/shared/ui/toast/app-toast'",
    `import { ${clientActions.join(', ')} } from '../lib/${featureDirectoryName}.actions'`,
    form && `import { ${openHelper} } from '../modals/${options.name}-form.modal'`,
  ].filter(Boolean)
  const confirmToggle = `
function confirmToggleActive(item: ${names.rowType}) {
  appToast.confirmAction(\`\${item.isActive ? 'Inactivar' : 'Activar'} \${String(item.${primary.name})}\`, {
    action: () => ${names.setActiveActionKey}Action({ id: item.id, isActive: !item.isActive }),
    confirmLabel: item.isActive ? 'Inactivar' : 'Activar',
    description: item.isActive ? 'El registro deja de estar disponible hasta que se active de nuevo.' : 'El registro vuelve a estar disponible.',
    variant: item.isActive ? 'warning' : 'accent',
  })
}
`
  const confirmDelete = `
function confirmDelete(item: ${names.rowType}) {
  appToast.confirmAction(\`Eliminar \${String(item.${primary.name})}\`, {
    action: () => ${names.deleteActionKey}Action({ id: item.id }),
    confirmLabel: 'Eliminar',
    description: 'Esta acción no se puede deshacer.',
    variant: 'danger',
  })
}
`
  const canManageState = gatesManage
    ? `  const canManage = useCanAccess({ permissions: [${options.managePermissions.map(permission => `'${permission}'`).join(', ')}] })\n`
    : ''
  const tableState = filter
    ? `  const [status, setStatus] = useState<StatusFilter>('all')
  const table = useDataTable({ fetchAction: ${names.loadActionKey}TableAction, fetchData: { isActive: toIsActiveFilter(status) } })`
    : `  const table = useDataTable({ fetchAction: ${names.loadActionKey}TableAction })`
  const createAction = createActionValue
    ? `      createAction={${gatesManage ? `canManage ? ${createActionValue} : undefined` : createActionValue}}\n`
    : ''

  return `${imports.join('\n')}
${toggle ? confirmToggle : ''}${resource.remove ? confirmDelete : ''}
export function ${names.resourcePascal}Table() {
${canManageState}${tableState}

  return (
    <DataTable
      ${jsxTextAttribute('ariaLabel', options.title)}
      columns={[
${columns.map((column, index) => columnLine(column, index === 0, resource.sortFields)).join('\n')}${statusColumn}${actionsColumn}
      ]}
${createAction}${filter ? '      filters={<StatusFilterSelect onChange={setStatus} value={status} />}\n' : ''}      ${jsxTextAttribute('searchPlaceholder', `Buscar en ${lowerFirst(options.title)}…`)}
      table={table}
    />
  )
}
`
}

function registeredOptionsModule(workspace: GeneratorWorkspace, endpoint: string, catalogs: string[]) {
  const source = workspace.read(optionProvidersFile)
  if (source === null) return undefined

  let config: unknown
  try {
    config = JSON.parse(source)
  } catch {
    throw new GeneratorError(`${optionProvidersFile} debe contener JSON válido.`)
  }
  const result = optionProvidersSchema.safeParse(config)
  if (!result.success) {
    const issue = result.error.issues[0]
    throw new GeneratorError(`Configuración inválida en ${optionProvidersFile}, entrada ${issue.path.join('.')}.`)
  }

  const provider = result.data[endpoint]
  return provider && catalogs.every(catalog => provider.catalogs.includes(catalog)) ? provider.module : undefined
}

function readCrudForm(
  workspace: GeneratorWorkspace,
  featureDirectoryName: string,
  options: CrudOptions,
  resource: NbaseCrudResource
): CrudForm {
  const specPath = `src/features/${featureDirectoryName}/forms/${normalizeFormName(options.form.name)}.form.json`
  let spec: FormSpec

  if (options.form.create) {
    if (workspace.exists(specPath)) {
      throw new GeneratorError(`Ya existe el formulario ${options.form.name}; elígelo en lugar de crear uno nuevo.`, 409)
    }

    spec = createContractCrudForm(resource, featureDirectoryName, options.form.name)
    const included = new Set(getFields(spec).map(field => field.name))
    const omitted = crudBodyFields(crudFormBody(resource))
      .map(field => field.name)
      .filter(name => !included.has(name))
    if (omitted.length > 0) {
      workspace.note(
        `El formulario base no incluye ${omitted.join(', ')}: el editor de formularios no puede representarlos con los datos del ` +
          'contrato (por ejemplo, objetos anidados). Agregarlos en el editor si hacen falta.'
      )
    }
    const names = getFormNames(spec)
    const existingFile = [names.paths.schema, names.paths.component].find(file => workspace.exists(file))
    if (existingFile) {
      throw new GeneratorError(`${existingFile} ya existe. Elige otro nombre o usa un formulario del editor.`, 409)
    }
  } else {
    const source = workspace.read(specPath)
    if (source === null) {
      throw new GeneratorError(`No existe el formulario ${specPath}. Créalo en el editor de formularios o genera uno base.`, 404)
    }
    spec = parseFormSpec(JSON.parse(source))
    if (!workspace.exists(getFormNames(spec).paths.component)) {
      throw new GeneratorError(`El formulario ${options.form.name} todavía no se generó; genéralo en el editor de formularios.`, 409)
    }
    if (spec.feature !== featureDirectoryName) {
      throw new GeneratorError(`El formulario ${options.form.name} pertenece a otra feature.`)
    }
  }
  const fields = getFields(spec)
  const names = getFormNames(spec)
  const formSources = options.form.create
    ? [
        { path: names.paths.schema, content: emitSchemaFile(spec) },
        { path: names.paths.component, content: emitComponentFile(spec) },
      ]
    : []
  const screenOptions = screenOptionFieldNames(fields)
  const explicitProvider = options.form.optionsProvider
  let optionsProvider: string | undefined
  if (screenOptions.length > 0) {
    const featureRoot = `src/features/${featureDirectoryName}`
    const formProvider = `${featureRoot}/${formOptionsModulePath(spec.name)}`
    const provider = explicitProvider
      ? `${featureRoot}/${explicitProvider}`
      : workspace.exists(formProvider)
        ? formProvider
        : registeredOptionsModule(workspace, resource.path, screenOptions)
    if (!provider) {
      throw new GeneratorError(
        `El formulario ${spec.name} necesita un proveedor para ${screenOptions.join(', ')}. ` +
          `Crear ${formProvider} o indicar otro módulo en Proveedor de opciones (--form-options).`
      )
    }
    if (!workspace.exists(provider)) throw new GeneratorError(`No existe el módulo de opciones ${provider}.`, 404)
    validateCrudOptionsProvider(workspace, provider, fields, formSources)
    optionsProvider = `@/${provider.slice('src/'.length, -'.ts'.length)}`
    workspace.note(`Proveedor de opciones del formulario ${spec.name} · ${provider}.`)
  } else if (explicitProvider) {
    throw new GeneratorError(`El formulario ${spec.name} no requiere un proveedor de opciones.`)
  }
  if (options.form.create) {
    workspace.write(names.paths.spec, `${JSON.stringify(spec, null, 2)}\n`)
    for (const file of formSources) workspace.write(file.path, file.content)
  } else {
    for (const note of crudFormCompatibility({ fields, name: spec.name }, resource).notes) {
      workspace.note(note)
    }
  }

  return { names, optionsProvider, schemaImport: `${featureDirectoryName}/${names.formName}-form.schema`, spec }
}

export function planCrud(workspace: GeneratorWorkspace, featureDirectoryName: string, options: CrudOptions) {
  ensureFeatureExists(workspace, featureDirectoryName)
  const resource = readCrudResource(workspace.root, options.endpoint)
  if (options.form.optionsProvider && !canSave(resource)) {
    throw new GeneratorError(`El recurso ${resource.path} no tiene alta ni edición y no usa proveedor de opciones.`)
  }
  const columns = pickColumns(resource.columns, options.columns, `GET ${resource.path}`)
  const names = getNames(featureDirectoryName, options)
  const root = `src/features/${featureDirectoryName}`
  const files = {
    client: `${root}/lib/${featureDirectoryName}.actions.ts`,
    contracts: `shared/contracts/${featureDirectoryName}.contracts.ts`,
    modal: `${root}/modals/${options.name}-form.modal.tsx`,
    schema: `shared/schemas/${names.crudSchemaImport}.ts`,
    server: `server/actions/${featureDirectoryName}/${featureDirectoryName}.actions.ts`,
    service: `server/services/${featureDirectoryName}/${options.name}.service.ts`,
    table: `${root}/components/${options.name}-table.tsx`,
  }
  const existingFile = [files.schema, files.service, files.table, files.modal].find(file => workspace.exists(file))

  if (existingFile) {
    throw new GeneratorError(`El CRUD ya tiene un archivo generado: ${existingFile}`, 409)
  }

  const actionKeys = [
    names.loadActionKey,
    ...(canSave(resource) ? [names.saveActionKey] : []),
    ...(canToggleActive(resource) ? [names.setActiveActionKey] : []),
    ...(resource.remove ? [names.deleteActionKey] : []),
  ]
  for (const actionKey of actionKeys) ensureUniqueActionName(workspace, `${names.featureKey}.${actionKey}`)

  const form = canSave(resource) ? readCrudForm(workspace, featureDirectoryName, options, resource) : null

  const contracts = workspace.read(files.contracts)
  const server = workspace.read(files.server)
  const client = workspace.read(files.client)

  workspace.write(files.schema, createSchema(resource, names, form))
  workspace.write(
    files.contracts,
    contracts === null ? createContractsFile(resource, names, options) : appendContracts(contracts, resource, names, options)
  )
  workspace.write(files.service, createService(resource, names, columns, form))
  workspace.write(
    files.server,
    server === null
      ? createServerActions(resource, featureDirectoryName, options, names)
      : appendServerActions(server, resource, featureDirectoryName, options, names)
  )
  workspace.write(
    files.client,
    client === null ? createClientActions(resource, names) : appendClientActions(client, resource, options, names)
  )
  workspace.write(files.table, createTable(resource, featureDirectoryName, options, names, columns, form))
  if (form) {
    workspace.write(files.modal, createModal(resource, featureDirectoryName, names, form))
  }

  if (options.page) {
    planPage(
      workspace,
      featureDirectoryName,
      { ...options.page, name: options.name, noIndex: false, permissions: options.permissions, roles: options.roles },
      {
        imports: [`import { ${names.resourcePascal}Table } from '../components/${options.name}-table'`],
        jsx: `<${names.resourcePascal}Table />`,
      }
    )
  }
}
