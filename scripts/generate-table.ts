import { tableOptionsSchema } from '../src/dev/feature-builder/core/generator-options'
import { fail } from './_shared/cli'
import { parseCliArguments, parseOptions, runGenerator, splitList } from './_shared/generators/cli'
import { toKebabCase, toTitleCase } from './_shared/generators/naming'
import { planTable } from './_shared/generators/table'

const usage = `Uso:

bun run generate:table -- --feature dashboard --name metrics [opciones]

Opciones:
  --feature <value>     Feature existente. Requerido.
  --name <value>        Nombre base de la tabla. Requerido.
  --title <value>       Título visible de referencia.
  --action <value>      Action de la feature que llama a un listado paginado de NBase, como listParameters.
                        Las columnas, el orden, la búsqueda y el filtro de estado salen del contrato.
                        Sin ella, la tabla usa datos de ejemplo.
  --columns <csv>       Campos de la fila que muestra la tabla con --action. Default: los tres primeros.
  --dry-run             Muestra el archivo sin escribirlo.
`

const args = parseCliArguments(process.argv.slice(2), usage)
const feature = args.string('--feature')
const name = args.string('--name')

if (!feature || !name) {
  fail('Debes indicar --feature y --name.')
}

const featureDirectoryName = toKebabCase(feature)
const options = parseOptions(tableOptionsSchema, {
  action: args.string('--action'),
  columns: splitList(args.string('--columns')),
  name: toKebabCase(name),
  title: args.string('--title') ?? toTitleCase(name),
})

await runGenerator(workspace => planTable(workspace, featureDirectoryName, options), {
  dryRun: args.has('--dry-run'),
  message: `Tabla generada: src/features/${featureDirectoryName}/components/${options.name}-table.tsx`,
})
