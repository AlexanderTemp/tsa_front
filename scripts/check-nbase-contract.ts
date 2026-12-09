import chalk from 'chalk'
import { type ContractChange, compareContracts } from '../src/dev/contract-checker/core/openapi-contract'
import { fail, highlightCommand, highlightPath, info, success, warn } from './_shared/cli'
import { loadOpenApi, readNbaseSnapshot, resolveNbaseOpenApiUrl } from './_shared/nbase-openapi'
import { readUsedNbaseOperations } from './_shared/nbase-operations'

const repositoryRoot = process.cwd()
const fromIndex = process.argv.indexOf('--from')
const source = fromIndex >= 0 ? process.argv[fromIndex + 1] : resolveNbaseOpenApiUrl(repositoryRoot)

if (!source) fail('Indicar la URL o el archivo después de --from.')

function printChange(change: ContractChange) {
  console.log(`  ${chalk.bold(change.location)}: ${change.message}`)
  const [first, ...others] = change.operations
  const more = others.length === 1 ? ' y 1 endpoint más' : ` y ${others.length} endpoints más`
  console.log(chalk.dim(`    ${first}${others.length > 0 ? more : ''}`))
}

try {
  const [snapshot, current] = await Promise.all([readNbaseSnapshot(repositoryRoot), loadOpenApi(source, repositoryRoot)])
  const report = compareContracts(snapshot, current, readUsedNbaseOperations(repositoryRoot))

  info(
    `Contrato del frontend comparado con ${highlightPath(source)}: ${report.checkedOperations} endpoints que usa el BFF (${report.skippedOperations} del contrato sin usar).`
  )

  if (report.compatible.length > 0) {
    warn(`${report.compatible.length} cambios compatibles:`)
    report.compatible.forEach(printChange)
  }

  if (report.breaking.length > 0) {
    console.error(chalk.red(`✗ ${report.breaking.length} cambios incompatibles:`))
    report.breaking.forEach(printChange)
    info(
      `Para adoptar el contrato nuevo: ${highlightCommand('bun run generate:nbase-api')}, corregir lo que marque ${highlightCommand('bun run check:types')} y ajustar los formularios que liste ${highlightCommand('generate:nbase-api')}.`
    )
    process.exit(1)
  }

  success('El backend cumple el contrato del frontend.')
} catch (error) {
  fail(error instanceof Error ? error.message : String(error))
}
