import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import chalk from 'chalk'
import openapiTS, { astToString } from 'openapi-typescript'
import { fail, highlightCommand, highlightPath, info, success, warn } from './_shared/cli'
import { crudTableReport } from './_shared/crud-table-sync'
import { formContractReport } from './_shared/form-compatibility'
import {
  loadOpenApi,
  nbasePermissionsFile,
  nbaseSnapshotFile,
  nbaseTypesFile,
  readPermissionCatalog,
  resolveNbaseOpenApiUrl,
} from './_shared/nbase-openapi'

const repositoryRoot = process.cwd()
const fromIndex = process.argv.indexOf('--from')
const source = fromIndex >= 0 ? process.argv[fromIndex + 1] : resolveNbaseOpenApiUrl(repositoryRoot)

if (!source) fail('Indicar la URL o el archivo después de --from.')

try {
  info(`Leyendo el contrato de ${highlightPath(source)}`)
  const document = await loadOpenApi(source, repositoryRoot)
  const types = astToString(await openapiTS(document as Parameters<typeof openapiTS>[0]))
  const header = `// Generado por \`bun run generate:nbase-api\` desde ${nbaseSnapshotFile}. No editar.\n\n`

  writeFileSync(path.join(repositoryRoot, nbaseSnapshotFile), `${JSON.stringify(document, null, 2)}\n`)
  writeFileSync(path.join(repositoryRoot, nbaseTypesFile), header + types)
  writeFileSync(
    path.join(repositoryRoot, nbasePermissionsFile),
    `${header}export const nbasePermissions = ${JSON.stringify(readPermissionCatalog(document))} as const\n\nexport type NbasePermission = (typeof nbasePermissions)[number]\n`
  )
  execFileSync('bunx', ['biome', 'format', '--write', nbasePermissionsFile], { cwd: repositoryRoot, stdio: 'ignore' })

  success(
    `Contrato guardado en ${highlightPath(nbaseSnapshotFile)}; tipos en ${highlightPath(nbaseTypesFile)} y ${highlightPath(nbasePermissionsFile)}.`
  )
  info(`Ejecutar ${highlightCommand('bun run check:types')} para ver el código que el cambio afecta.`)

  const forms = formContractReport(repositoryRoot)
  if (forms.length > 0) {
    warn(`${forms.length === 1 ? '1 formulario no coincide' : `${forms.length} formularios no coinciden`} con el contrato:`)
    for (const form of forms) {
      console.log(`  ${chalk.bold(`${form.feature}/${form.name}`)} ${chalk.dim(`/__dev/formularios?editar=${form.feature}/${form.name}`)}`)
      for (const target of form.targets) {
        console.log(chalk.dim(`    ${target.label}`))
        for (const note of target.result.notes) console.log(`    ${note}`)
      }
    }
    info('Abrir cada formulario en el editor, ajustar sus campos al contrato desde la pestaña Formulario y regenerarlo.')
  }

  const tables = crudTableReport(repositoryRoot)
  if (tables.length > 0) {
    warn(`${tables.length === 1 ? '1 tabla de CRUD no coincide' : `${tables.length} tablas de CRUD no coinciden`} con el contrato:`)
    for (const table of tables) {
      console.log(`  ${chalk.bold(`${table.feature}/${table.name}`)} ${chalk.dim(`/__dev/flujo?feature=${table.feature}`)}`)
      console.log(chalk.dim(`    ${table.endpoint}`))
      for (const note of table.notes) console.log(`    ${note}`)
    }
    info('Abrir la tabla en el mapa de flujo y aplicar Actualizar desde el contrato.')
  }
} catch (error) {
  fail(error instanceof Error ? error.message : String(error))
}
