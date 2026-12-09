import type { IncomingMessage, ServerResponse } from 'node:http'
import { z } from 'zod'
import { appRoles } from '../../shared/core/roles'
import { type ContractCheckResult, compareContracts } from '../../src/dev/contract-checker/core/openapi-contract'
import { generationRequestSchema } from '../../src/dev/feature-builder/core/generator-options'
import type { FormBuilderProject, FormContractFields } from '../../src/dev/form-builder/core/file-plan'
import { applyCrudTableSync, planCrudTableSync } from '../_shared/crud-table-sync'
import { buildFlowGraph } from '../_shared/flow-map'
import {
  applyFormDeletion,
  applyFormFiles,
  listFeatures,
  listFormActions,
  listFormSummaries,
  parseFormSpec,
  planFormDeletion,
  planFormFiles,
  readFormSpec,
} from '../_shared/form-builder-files'
import { formContractNames, formTargetCompatibility } from '../_shared/form-compatibility'
import { GeneratorError } from '../_shared/generators/errors'
import { listFeatureProject, planGeneration } from '../_shared/generators/generation'
import { applyPlannedFiles, createWorkspace, planChanges, runCodegen } from '../_shared/generators/workspace'
import { listNbaseBodyEndpoints, readNbaseBody } from '../_shared/nbase-endpoints'
import { contractFormFields } from '../_shared/nbase-form-fields'
import { loadOpenApi, readNbaseSnapshot, resolveNbaseOpenApiUrl } from '../_shared/nbase-openapi'
import { readUsedNbaseOperations } from '../_shared/nbase-operations'
import { scanNbaseUsages } from '../_shared/nbase-usages'

const maxBodyBytes = 512 * 1024

const loadProjectModule = (relativePath: string) => import(/* @vite-ignore */ `/${relativePath}`) as Promise<Record<string, unknown>>

async function readJsonBody(request: IncomingMessage) {
  const chunks: Buffer[] = []
  let size = 0

  for await (const chunk of request) {
    size += chunk.length

    if (size > maxBodyBytes) {
      throw new GeneratorError('La petición es demasiado grande.', 413)
    }

    chunks.push(chunk as Buffer)
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>
  } catch {
    throw new GeneratorError('El cuerpo de la petición no es JSON válido.')
  }
}

function readExpectedHashes(body: Record<string, unknown>) {
  const expectedHashes = body.expectedHashes

  if (typeof expectedHashes !== 'object' || expectedHashes === null) {
    throw new GeneratorError('Faltan los hashes de la vista previa.')
  }

  return expectedHashes as Record<string, string>
}

/** `feature` y `name` solo sirven para buscar un spec existente; nunca se usan para construir rutas. */
function readFormKey(body: Record<string, unknown>) {
  return { feature: String(body.feature ?? ''), name: String(body.name ?? '') }
}

function sendJson(response: ServerResponse, status: number, payload: unknown) {
  response.statusCode = status
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.setHeader('Cache-Control', 'no-store')
  response.end(JSON.stringify(payload))
}

async function handleFormRequest(repositoryRoot: string, request: IncomingMessage, response: ServerResponse) {
  const url = new URL(request.url ?? '/', 'http://localhost')

  if (request.method === 'GET' && url.pathname === '/project') {
    return sendJson(response, 200, {
      actions: listFormActions(repositoryRoot),
      endpoints: listNbaseBodyEndpoints(repositoryRoot),
      features: listFeatures(repositoryRoot),
      forms: listFormSummaries(repositoryRoot),
      roles: Object.entries(appRoles).map(([key, label]) => ({ key, label })),
    } satisfies FormBuilderProject)
  }

  if (request.method === 'POST' && url.pathname === '/compatibility') {
    const body = await readJsonBody(request)
    const spec = parseFormSpec(body.spec)
    return sendJson(response, 200, await formTargetCompatibility(repositoryRoot, spec, loadProjectModule))
  }

  if (request.method === 'GET' && url.pathname === '/contract-fields') {
    const body = readNbaseBody(repositoryRoot, url.searchParams.get('endpoint') ?? '')
    return sendJson(response, 200, { dto: body.dto, ...contractFormFields(body.fields) } satisfies FormContractFields)
  }

  if (request.method === 'GET' && url.pathname === '/contract-names') {
    const query = contractNamesSchema.safeParse(Object.fromEntries(url.searchParams))
    if (!query.success) throw new GeneratorError('Indica la feature y el nombre del formulario.')
    return sendJson(response, 200, formContractNames(repositoryRoot, query.data))
  }

  if (request.method === 'GET' && url.pathname === '/spec') {
    const spec = readFormSpec(repositoryRoot, url.searchParams.get('feature') ?? '', url.searchParams.get('name') ?? '')
    return sendJson(response, 200, { spec })
  }

  if (request.method === 'POST' && url.pathname === '/plan') {
    const body = await readJsonBody(request)
    return sendJson(response, 200, planFormFiles(repositoryRoot, parseFormSpec(body.spec)))
  }

  if (request.method === 'POST' && url.pathname === '/apply') {
    const body = await readJsonBody(request)
    return sendJson(response, 200, applyFormFiles(repositoryRoot, parseFormSpec(body.spec), readExpectedHashes(body)))
  }

  if (request.method === 'POST' && url.pathname === '/delete-plan') {
    const { feature, name } = readFormKey(await readJsonBody(request))
    return sendJson(response, 200, planFormDeletion(repositoryRoot, feature, name))
  }

  if (request.method === 'POST' && url.pathname === '/delete') {
    const body = await readJsonBody(request)
    const { feature, name } = readFormKey(body)
    return sendJson(response, 200, applyFormDeletion(repositoryRoot, feature, name, readExpectedHashes(body)))
  }

  return sendJson(response, 404, { message: 'Ruta no encontrada.' })
}

function parseGenerationRequest(value: unknown) {
  const result = generationRequestSchema.safeParse(value)

  if (!result.success) {
    const details = result.error.issues
      .slice(0, 5)
      .map(issue => `${issue.path.join('.') || 'solicitud'}: ${issue.message}`)
      .join('; ')
    throw new GeneratorError(`La generación no es válida. ${details}`)
  }

  return result.data
}

async function planRequest(repositoryRoot: string, value: unknown) {
  const workspace = createWorkspace(repositoryRoot)
  planGeneration(workspace, parseGenerationRequest(value))
  return planChanges(repositoryRoot, workspace.changes(), workspace.notes())
}

async function handleFeatureRequest(repositoryRoot: string, request: IncomingMessage, response: ServerResponse) {
  const url = new URL(request.url ?? '/', 'http://localhost')

  if (request.method === 'GET' && url.pathname === '/project') {
    return sendJson(response, 200, listFeatureProject(repositoryRoot))
  }

  if (request.method === 'POST' && url.pathname === '/plan') {
    const body = await readJsonBody(request)
    return sendJson(response, 200, await planRequest(repositoryRoot, body.request))
  }

  if (request.method === 'POST' && url.pathname === '/apply') {
    const body = await readJsonBody(request)
    // El plan se recalcula en el servidor: el cliente nunca envía el contenido que se escribe.
    const plan = await planRequest(repositoryRoot, body.request)
    const written = applyPlannedFiles(repositoryRoot, plan.files, readExpectedHashes(body))
    if (written.length > 0) runCodegen(repositoryRoot)
    return sendJson(response, 200, { written })
  }

  return sendJson(response, 404, { message: 'Ruta no encontrada.' })
}

async function handleContractRequest(repositoryRoot: string, request: IncomingMessage, response: ServerResponse) {
  const url = new URL(request.url ?? '/', 'http://localhost')

  if (request.method === 'GET' && url.pathname === '/report') {
    const source = resolveNbaseOpenApiUrl(repositoryRoot)
    const [snapshot, current] = await Promise.all([readNbaseSnapshot(repositoryRoot), loadOpenApi(source, repositoryRoot)]).catch(
      (error: unknown) => {
        throw new GeneratorError(error instanceof Error ? error.message : String(error), 502)
      }
    )
    let usedOperations: Set<string>
    try {
      usedOperations = readUsedNbaseOperations(repositoryRoot)
    } catch (error) {
      throw new GeneratorError(error instanceof Error ? error.message : String(error), 422)
    }
    const result: ContractCheckResult = {
      report: compareContracts(snapshot, current, usedOperations),
      snapshot: snapshot.info ?? {},
      source,
      usages: scanNbaseUsages(repositoryRoot),
    }
    return sendJson(response, 200, result)
  }

  return sendJson(response, 404, { message: 'Ruta no encontrada.' })
}

const flowRoutesSchema = z.object({
  routes: z
    .array(
      z.object({
        component: z.string().regex(/^[A-Za-z_$][\w$]*$/),
        feature: z.string().regex(/^[a-z][a-z0-9-]*$/),
        path: z.string().max(300),
        title: z.string().max(200),
      })
    )
    .max(500),
})

const fieldNameSchema = z.string().regex(/^[A-Za-z_$][\w$]*$/)

const contractNamesSchema = z.object({
  endpoint: z.string().max(300).optional(),
  feature: z.string().regex(/^[a-z][a-z0-9-]*$/),
  name: z.string().regex(/^[a-z][a-z0-9-]*$/),
})

const crudTableSyncSchema = z.object({
  choices: z.object({ columns: z.array(fieldNameSchema).max(50), renames: z.record(fieldNameSchema, fieldNameSchema) }).optional(),
  feature: z.string().regex(/^[a-z][a-z0-9-]*$/),
  name: z.string().regex(/^[a-z][a-z0-9-]*$/),
})

async function handleFlowRequest(repositoryRoot: string, request: IncomingMessage, response: ServerResponse) {
  const url = new URL(request.url ?? '/', 'http://localhost')

  if (request.method === 'POST' && url.pathname === '/graph') {
    const body = flowRoutesSchema.safeParse(await readJsonBody(request))
    if (!body.success) return sendJson(response, 400, { message: 'Las rutas enviadas no son válidas.' })
    return sendJson(response, 200, buildFlowGraph(repositoryRoot, body.data.routes))
  }

  if (request.method === 'POST' && (url.pathname === '/table-sync' || url.pathname === '/table-sync/apply')) {
    const body = await readJsonBody(request)
    const parsed = crudTableSyncSchema.safeParse(body)
    if (!parsed.success) return sendJson(response, 400, { message: 'La tabla o las opciones enviadas no son válidas.' })
    const { choices, feature, name } = parsed.data

    if (url.pathname === '/table-sync') return sendJson(response, 200, await planCrudTableSync(repositoryRoot, { feature, name }, choices))
    if (!choices) return sendJson(response, 400, { message: 'Faltan las opciones de la vista previa.' })
    return sendJson(response, 200, await applyCrudTableSync(repositoryRoot, { feature, name }, choices, readExpectedHashes(body)))
  }

  return sendJson(response, 404, { message: 'Ruta no encontrada.' })
}

const handlers = { contract: handleContractRequest, feature: handleFeatureRequest, flow: handleFlowRequest, form: handleFormRequest }

export type DevToolsEndpoint = keyof typeof handlers

export async function handleDevToolsRequest(
  endpoint: DevToolsEndpoint,
  repositoryRoot: string,
  request: IncomingMessage,
  response: ServerResponse,
  logError: (message: string) => void
) {
  try {
    await handlers[endpoint](repositoryRoot, request, response)
  } catch (error) {
    const status = error instanceof GeneratorError ? error.status : 500
    const message = error instanceof Error ? error.message : 'Error inesperado de las herramientas de desarrollo.'

    if (status === 500) {
      logError(message)
    }

    sendJson(response, status, { message })
  }
}
