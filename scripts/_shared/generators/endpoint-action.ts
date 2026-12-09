import type { OpenApiDocument } from '../../../src/dev/contract-checker/core/openapi-contract'
import { inputFieldsSource, type NbaseEndpointDescription, toZodSource } from '../nbase-endpoints'
import type { ActionTemplate } from './action'
import { toCamelCase, toPascalCase } from './naming'

type EndpointActionNames = {
  actionName: string
  contractsConstName: string
  featureDirectoryName: string
}

function resultSource(document: OpenApiDocument, endpoint: NbaseEndpointDescription, actionName: string) {
  const resultSchema = `${toCamelCase(actionName)}ResultSchema`
  const resultType = `${toPascalCase(actionName)}Result`
  const operation = `\`${endpoint.method} ${endpoint.path}\``
  const { result } = endpoint

  switch (result.kind) {
    case 'empty':
      return `/** ${operation} responde sin contenido. */\nexport type ${resultType} = null\n`
    case 'dto-list':
      return `/** Elemento de la respuesta de ${operation} (\`${result.dto}[]\`). */
export const ${toCamelCase(actionName)}ResultItemSchema = ${toZodSource(document, result.schema, 'output')}

const ${resultSchema} = z.array(${toCamelCase(actionName)}ResultItemSchema)

export type ${resultType} = z.infer<typeof ${resultSchema}>
`
    default:
      return `/** Respuesta de ${operation}${result.kind === 'dto' ? ` (\`${result.dto}\`)` : ''}. */
export const ${resultSchema} = ${toZodSource(document, result.schema, 'output')}

export type ${resultType} = z.infer<typeof ${resultSchema}>
`
  }
}

function schemaFile(document: OpenApiDocument, endpoint: NbaseEndpointDescription, actionName: string) {
  const schemaName = `${toCamelCase(actionName)}Schema`
  const inputSource = inputFieldsSource(document, endpoint.fields)
  const outputSource = resultSource(document, endpoint, actionName)
  const formatImport = `${inputSource}\n${outputSource}`.includes('isValidEmail')
    ? "import { isValidEmail } from '../core/string-formats'\n"
    : ''

  return `import { z } from 'zod'
${formatImport}

/** Entrada de la action: parámetros${endpoint.bodyDto ? ' y cuerpo' : ''} de \`${endpoint.method} ${endpoint.path}\` en el contrato de NBase. */
export const ${schemaName} = z.object({
${inputSource}
})

${outputSource}`
}

function requestSource(endpoint: NbaseEndpointDescription) {
  const pathFields = endpoint.fields.filter(field => field.source === 'path')
  const queryFields = endpoint.fields.filter(field => field.source === 'query')
  const hasBody = endpoint.fields.some(field => field.source === 'body')
  const separated = [...pathFields, ...queryFields].map(field => field.name)
  const destructures = hasBody && separated.length > 0
  const value = (name: string) => (destructures ? name : `input.${name}`)
  const bodyValue = separated.length > 0 ? 'body' : 'input'
  const typedBody = endpoint.bodyDto ? `${bodyValue} satisfies NbaseSchema<'${endpoint.bodyDto}'>` : bodyValue
  // NbaseQuery solo conoce los parámetros de los listados (GET).
  const querySatisfies = endpoint.method === 'GET' ? ` satisfies NbaseQuery<'${endpoint.path}'>` : ''

  const parts = [
    `method: '${endpoint.method}'`,
    `path: '${endpoint.path}'`,
    pathFields.length > 0
      ? `params: { ${pathFields.map(field => (destructures ? field.name : `${field.name}: ${value(field.name)}`)).join(', ')} }`
      : '',
    queryFields.length > 0
      ? `query: { ${queryFields.map(field => `${field.name}: toQueryValue(${value(field.name)})`).join(', ')} }${querySatisfies}`
      : '',
    hasBody ? `body: ${typedBody}` : '',
  ].filter(Boolean)

  return {
    destructure: destructures ? `  const { ${separated.join(', ')}, ...body } = input\n` : '',
    request: `{ ${parts.join(', ')} }`,
    usesInput: endpoint.fields.length > 0,
    usesQuery: queryFields.length > 0,
  }
}

function responseArgument(endpoint: NbaseEndpointDescription, actionName: string) {
  const { result } = endpoint
  const resultSchema = `${toCamelCase(actionName)}ResultSchema`

  switch (result.kind) {
    case 'empty':
      return null
    case 'dto':
      return `nbaseResponse('${result.dto}', ${resultSchema})`
    case 'dto-list':
      return `z.array(nbaseResponse('${result.dto}', ${toCamelCase(actionName)}ResultItemSchema))`
    case 'schema':
      return resultSchema
  }
}

export function endpointActionTemplate(
  document: OpenApiDocument,
  endpoint: NbaseEndpointDescription,
  { actionName, contractsConstName, featureDirectoryName }: EndpointActionNames
): ActionTemplate {
  const actionKey = toCamelCase(actionName)
  const resultType = `${toPascalCase(actionName)}Result`
  const schemaPath = `${featureDirectoryName}/${actionName}.schema`
  const request = requestSource(endpoint)
  const response = responseArgument(endpoint, actionName)
  const result = endpoint.result
  const resultImports =
    result.kind === 'empty' ? [] : [result.kind === 'dto-list' ? `${actionKey}ResultItemSchema` : `${actionKey}ResultSchema`]

  const nbaseApiImports = [
    ...(response?.includes('nbaseResponse') ? ['nbaseResponse'] : []),
    ...(endpoint.bodyDto ? ['type NbaseSchema'] : []),
    ...(request.usesQuery && endpoint.method === 'GET' ? ['type NbaseQuery'] : []),
  ]

  const call = `await nbaseRequest(token, ${request.request}${response ? `, ${response}` : ''})`
  const message = `'${toPascalCase(actionName)} completado.'`
  const returned = result.kind === 'empty' ? `result.ok ? { ok: true as const, value: null } : result` : 'result'

  return {
    contractImports: [
      { module: `../schemas/${schemaPath}`, names: [`type ${resultType}`] },
      { module: `../schemas/${schemaPath}`, names: [`${actionKey}Schema`] },
    ],
    payloadType: `type ${toPascalCase(actionName)}Payload = {\n  data: ${resultType}\n}`,
    schema: schemaFile(document, endpoint, actionName),
    serverAction: `/** \`${endpoint.method} ${endpoint.path}\` de NBase. */
const ${actionKey} = protectedAction(${contractsConstName}.${actionKey}, async (${request.usesInput ? 'input' : '_input'}, token) => {
${request.destructure}  const result = ${call}
  return toActionResult(${returned}, ${message})
})`,
    serverImports: [
      { module: '../../utils/nbase-client', names: ['nbaseRequest', 'toActionResult', ...(request.usesQuery ? ['toQueryValue'] : [])] },
      ...(nbaseApiImports.length > 0 ? [{ module: '../../utils/nbase-api', names: nbaseApiImports }] : []),
      ...(resultImports.length > 0 ? [{ module: `../../../shared/schemas/${schemaPath}`, names: resultImports }] : []),
      ...(result.kind === 'dto-list' ? [{ module: 'zod', names: ['z'] }] : []),
    ],
  }
}

export type FormEndpointNames = EndpointActionNames & {
  form: { payloadFunctionName: string; schemaModule: string; schemaName: string; title: string }
}

/**
 * Action de un formulario del editor: valida con el schema del formulario y, en el servidor, convierte los valores con
 * `to<X>FormPayload` y arma el cuerpo con `toNbaseBody`, igual que el servicio de un CRUD.
 */
export function formEndpointActionTemplate(
  document: OpenApiDocument,
  endpoint: NbaseEndpointDescription,
  { actionName, contractsConstName, featureDirectoryName, form }: FormEndpointNames
): ActionTemplate {
  const actionKey = toCamelCase(actionName)
  const resultType = `${toPascalCase(actionName)}Result`
  const schemaPath = `${featureDirectoryName}/${actionName}.schema`
  const response = responseArgument(endpoint, actionName)
  const result = endpoint.result
  const resultImports =
    result.kind === 'empty' ? [] : [result.kind === 'dto-list' ? `${actionKey}ResultItemSchema` : `${actionKey}ResultSchema`]
  const bodyFields = endpoint.fields.filter(field => field.source === 'body').map(field => `'${field.name}'`)
  const clearable =
    endpoint.method === 'POST'
      ? []
      : endpoint.fields.filter(field => field.source === 'body' && field.schema.nullable).map(field => `'${field.name}'`)
  const bodyDescription = `{ fields: [${bodyFields.join(', ')}]${clearable.length > 0 ? `, clearable: [${clearable.join(', ')}]` : ''} }`
  const call = `await nbaseRequest(token, { method: '${endpoint.method}', path: '${endpoint.path}', body }${response ? `, ${response}` : ''})`
  const returned = result.kind === 'empty' ? `result.ok ? { ok: true as const, value: null } : result` : 'result'
  const dto = endpoint.bodyDto ? ` (\`${endpoint.bodyDto}\`)` : ''

  return {
    contractImports: [
      { module: `../schemas/${form.schemaModule}`, names: [form.schemaName] },
      { module: `../schemas/${schemaPath}`, names: [`type ${resultType}`] },
    ],
    input: { schema: form.schemaName },
    payloadType: `type ${toPascalCase(actionName)}Payload = {\n  data: ${resultType}\n}`,
    schema: `${result.kind === 'empty' ? '' : "import { z } from 'zod'\n\n"}${resultSource(document, endpoint, actionName)}`,
    serverAction: `/** \`${endpoint.method} ${endpoint.path}\` de NBase con los valores del formulario "${form.title}". */
const ${actionKey} = protectedAction(${contractsConstName}.${actionKey}, async (input, token) => {
  // Campos de \`${endpoint.method} ${endpoint.path}\`${dto}: el backend rechaza los demás.
  const body = toNbaseBody(${form.payloadFunctionName}(input), ${bodyDescription})
  const result = ${call}
  return toActionResult(${returned}, 'Formulario enviado.')
})`,
    serverImports: [
      { module: '../../utils/nbase-client', names: ['nbaseRequest', 'toActionResult', 'toNbaseBody'] },
      ...(response?.includes('nbaseResponse') ? [{ module: '../../utils/nbase-api', names: ['nbaseResponse'] }] : []),
      ...(resultImports.length > 0 ? [{ module: `../../../shared/schemas/${schemaPath}`, names: resultImports }] : []),
      { module: `../../../shared/schemas/${form.schemaModule}`, names: [form.payloadFunctionName] },
      ...(result.kind === 'dto-list' ? [{ module: 'zod', names: ['z'] }] : []),
    ],
  }
}
