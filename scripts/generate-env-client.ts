import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { highlightPath, info, success } from './_shared/cli'
import { buildClientEnvTemplate, buildClientEnvTypes, parseClientEnvironmentKeys } from './_shared/client-env'

const sourceFile = '.env.example'
const outputFile = '.env.frontend'
const typesOutputFile = 'src/generated/client-environment.generated.d.ts'

info(`Generando el contrato de variables públicas desde ${highlightPath(sourceFile)}`)

const source = await readFile(sourceFile, 'utf8')
const clientEnvironmentKeys = parseClientEnvironmentKeys(source)

await mkdir('src/generated', { recursive: true })
await Promise.all([
  writeFile(outputFile, buildClientEnvTemplate(clientEnvironmentKeys), 'utf8'),
  writeFile(typesOutputFile, buildClientEnvTypes(clientEnvironmentKeys), 'utf8'),
])

success(`Archivos actualizados: ${highlightPath(outputFile)}, ${highlightPath(typesOutputFile)}`)
