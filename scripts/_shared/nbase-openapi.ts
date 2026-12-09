import { readFileSync } from 'node:fs'
import path from 'node:path'
import { parseEnv } from 'node:util'
import type { OpenApiDocument } from '../../src/dev/contract-checker/core/openapi-contract'

export const nbaseSnapshotFile = 'server/generated/nbase-openapi.json'
export const nbaseTypesFile = 'server/generated/nbase-api.d.ts'
export const nbasePermissionsFile = 'shared/generated/nbase-permissions.ts'

const defaultBackendBaseUrl = 'http://localhost:7320/api/v1'
const fetchTimeoutMs = 10_000

function readEnvFile(repositoryRoot: string) {
  try {
    return parseEnv(readFileSync(path.join(repositoryRoot, '.env'), 'utf8'))
  } catch {
    return {}
  }
}

export function resolveNbaseOpenApiUrl(repositoryRoot: string) {
  const env = { ...readEnvFile(repositoryRoot), ...process.env }
  return env.NBASE_OPENAPI_URL || new URL('/docs-json', env.BACKEND_BASE_URL || defaultBackendBaseUrl).toString()
}

function parseOpenApi(text: string, source: string): OpenApiDocument {
  let document: Partial<OpenApiDocument>

  try {
    document = JSON.parse(text) as Partial<OpenApiDocument>
  } catch {
    throw new Error(`${source} no contiene JSON válido.`)
  }

  if (typeof document.openapi !== 'string' || typeof document.paths !== 'object' || document.paths === null) {
    throw new Error(`${source} no es un documento OpenAPI.`)
  }

  return document as OpenApiDocument
}

export async function loadOpenApi(source: string, repositoryRoot: string): Promise<OpenApiDocument> {
  if (!/^https?:\/\//.test(source)) {
    try {
      return parseOpenApi(readFileSync(path.resolve(repositoryRoot, source), 'utf8'), source)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') throw new Error(`No existe el archivo ${source}.`)
      throw error
    }
  }

  const hint = 'Verificar que el backend esté en ejecución y con SWAGGER_ENABLED activo, o indicar la URL en NBASE_OPENAPI_URL.'
  let response: Response

  try {
    response = await fetch(source, { signal: AbortSignal.timeout(fetchTimeoutMs) })
  } catch {
    throw new Error(`No se pudo conectar con ${source}. ${hint}`)
  }

  if (!response.ok) {
    throw new Error(`${source} respondió HTTP ${response.status}. ${hint}`)
  }

  return parseOpenApi(await response.text(), source)
}

export function readNbaseSnapshot(repositoryRoot: string) {
  return loadOpenApi(nbaseSnapshotFile, repositoryRoot)
}

export function readPermissionCatalog(document: OpenApiDocument) {
  const permissions = document.components?.schemas?.SessionDto?.properties?.permissions?.items?.enum
  if (!permissions?.every(permission => typeof permission === 'string')) {
    throw new Error('El contrato no declara el catálogo de permisos en SessionDto.permissions.')
  }
  return permissions as string[]
}
