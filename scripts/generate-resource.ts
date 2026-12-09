import { pageOptionsSchema, resourceOptionsSchema } from '../src/dev/feature-builder/core/generator-options'
import { fail } from './_shared/cli'
import { parseCliArguments, parseOptions, runGenerator } from './_shared/generators/cli'
import { toKebabCase, toTitleCase } from './_shared/generators/naming'
import { planResource } from './_shared/generators/resource'

const usage = `Uso:

bun run generate:resource -- --feature dashboard --name incidents [opciones]

Opciones:
  --feature <value>      Feature existente. Requerido.
  --name <value>         Nombre del recurso. Requerido.
  --title <value>        Título visible del recurso.
  --access <value>       public | protected. Default: protected.
  --action-name <value>  Nombre de la action base. Default: load-<resource>.
  --modal-name <value>   Nombre del modal. Default: <resource>-details.
  --table-name <value>   Nombre base de la tabla. Default: <resource>.
  --with-page           Registra una página que muestra el recurso en /<feature>/<resource>.
  --dry-run              Muestra los cambios sin escribir archivos.
`

const args = parseCliArguments(process.argv.slice(2), usage)
const feature = args.string('--feature')
const name = args.string('--name')

if (!feature || !name) {
  fail('Debes indicar --feature y --name.')
}

const featureDirectoryName = toKebabCase(feature)
const resourceName = toKebabCase(name)
const optionalName = (flag: string, fallback: string) => {
  const value = args.string(flag)
  return value ? toKebabCase(value) : fallback
}
const options = parseOptions(resourceOptionsSchema, {
  access: args.string('--access') ?? 'protected',
  actionName: optionalName('--action-name', `load-${resourceName}`),
  modalName: optionalName('--modal-name', `${resourceName}-details`),
  name: resourceName,
  tableName: optionalName('--table-name', resourceName),
  title: args.string('--title') ?? toTitleCase(resourceName),
})

const page = args.has('--with-page')
  ? parseOptions(pageOptionsSchema, {
      description: `Recurso de ${options.title}.`,
      name: resourceName,
      navigation: { icon: 'page.docs', order: 100, section: 'General' },
      noIndex: false,
      permissions: [],
      roles: [],
      route: `/${featureDirectoryName}/${resourceName}`,
      title: options.title,
    })
  : undefined

await runGenerator(workspace => planResource(workspace, featureDirectoryName, options, page), {
  dryRun: args.has('--dry-run'),
  message: `Resource generado: src/features/${featureDirectoryName}/components/${resourceName}-workspace.tsx`,
})
