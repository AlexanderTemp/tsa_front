import { modalOptionsSchema } from '../src/dev/feature-builder/core/generator-options'
import { fail } from './_shared/cli'
import { parseCliArguments, parseOptions, runGenerator } from './_shared/generators/cli'
import { planModal } from './_shared/generators/modal'
import { toKebabCase, toTitleCase } from './_shared/generators/naming'

const usage = `Uso:

bun run generate:modal -- --feature dashboard --name health-check [opciones]

Opciones:
  --feature <value>     Feature existente. Requerido.
  --name <value>        Nombre del modal. Requerido.
  --title <value>       Título visible del modal.
  --size <value>        xs | sm | md | lg | xl | 2xl | 3xl | 4xl | 5xl | cover | full. Default: md.
  --presentation <value> drawer | modal. Default: drawer, a la derecha.
  --placement <value>   auto | top | center | bottom, solo con --presentation modal. Default: center.
  --backdrop <value>    opaque | blur | transparent. Default: blur.
  --dry-run             Muestra el archivo sin escribirlo.
`

const args = parseCliArguments(process.argv.slice(2), usage)
const feature = args.string('--feature')
const name = args.string('--name')

if (!feature || !name) {
  fail('Debes indicar --feature y --name.')
}

const featureDirectoryName = toKebabCase(feature)
const options = parseOptions(modalOptionsSchema, {
  backdrop: args.string('--backdrop') ?? 'blur',
  name: toKebabCase(name),
  placement: args.string('--placement') ?? 'center',
  presentation: args.string('--presentation') ?? 'drawer',
  size: args.string('--size') ?? 'md',
  title: args.string('--title') ?? toTitleCase(name),
})

await runGenerator(workspace => planModal(workspace, featureDirectoryName, options), {
  dryRun: args.has('--dry-run'),
  message: `Modal generado: src/features/${featureDirectoryName}/modals/${options.name}.modal.tsx`,
})
