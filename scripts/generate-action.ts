import chalk from 'chalk'
import { actionOptionsSchema } from '../src/dev/feature-builder/core/generator-options'
import { fail } from './_shared/cli'
import { planAction } from './_shared/generators/action'
import { parseCliArguments, parseOptions, runGenerator, splitList } from './_shared/generators/cli'
import { toCamelCase, toKebabCase } from './_shared/generators/naming'
import { listNbaseEndpoints } from './_shared/nbase-endpoints'

const usage = `Uso:

bun run generate:action -- --feature reports --name load-summary [opciones]
bun run generate:action -- --list-endpoints

Opciones:
  --feature <value>    Feature existente. Requerido.
  --name <value>       Nombre de la action. Requerido.
  --endpoint <value>   Endpoint del backend que llama la action, como "GET /roles/{id}". Los tipos de la
                       entrada, el cuerpo y la respuesta salen del contrato. Sin él, la action devuelve
                       datos de ejemplo.
  --list-endpoints     Lista los endpoints del contrato que una action puede llamar.
  --access <value>     public | protected. Default: protected. Con --endpoint, siempre protected.
  --permissions <csv>  Permisos del backend que exige la acción (todos). Solo aplica a acciones protected.
  --roles <csv>        Claves de appRoles. Solo aplica a acciones protected.
  --dry-run            Muestra lo que se generaría sin escribir archivos.
`

const args = parseCliArguments(process.argv.slice(2), usage)

if (args.has('--list-endpoints')) {
  for (const endpoint of listNbaseEndpoints(process.cwd())) {
    const status = endpoint.used ? chalk.dim('en uso ') : chalk.green('libre  ')
    console.log(`${status} ${endpoint.key.padEnd(36)} ${chalk.dim(endpoint.summary)}`)
  }
  process.exit(0)
}

const feature = args.string('--feature')
const name = args.string('--name')

if (!feature || !name) {
  fail('Debes indicar --feature y --name.')
}

const featureDirectoryName = toKebabCase(feature)
const options = parseOptions(actionOptionsSchema, {
  access: args.string('--access') ?? 'protected',
  endpoint: args.string('--endpoint'),
  name: toKebabCase(name),
  permissions: splitList(args.string('--permissions')),
  roles: splitList(args.string('--roles')),
})

await runGenerator(workspace => planAction(workspace, featureDirectoryName, options), {
  dryRun: args.has('--dry-run'),
  message: `Action generada: ${toCamelCase(featureDirectoryName)}.${toCamelCase(options.name)}`,
})
