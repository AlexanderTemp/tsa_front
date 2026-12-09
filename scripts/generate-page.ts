import { pageOptionsSchema } from '../src/dev/feature-builder/core/generator-options'
import { fail } from './_shared/cli'
import { parseCliArguments, parseOptions, runGenerator, splitList } from './_shared/generators/cli'
import { toKebabCase, toTitleCase } from './_shared/generators/naming'
import { planPage } from './_shared/generators/page'

const usage = `Uso:

bun run generate:page -- --feature settings --name notifications [opciones]

Opciones:
  --feature <value>    Feature existente. Requerido.
  --name <value>       Nombre de la página. Requerido.
  --title <value>      Título visible. Default: deriva de --name.
  --description <val>  Descripción de la ruta.
  --route <value>      Ruta absoluta. Default: /<feature>/<name>.
  --access <value>     public | guest | protected. Por defecto hereda del manifest.
  --shell <value>      none | workspace | settings. Por defecto hereda del manifest.
  --no-navigation      No crea el item de navegación (por defecto la página aparece en el menú).
  --section <value>    Sección de navegación. Default: General.
  --order <value>      Orden de navegación. Default: 100.
  --icon <value>       Ruta dentro de appIcons. Default: page.docs.
  --permissions <csv>  Permisos del backend que exige la página (todos), separados por coma.
  --roles <csv>        Claves de appRoles separadas por coma.
  --no-index           Agrega noindex a los metadatos para que los buscadores web no indexen la página.
  --dry-run            Muestra los archivos afectados sin escribirlos.
`

const args = parseCliArguments(process.argv.slice(2), usage)
const feature = args.string('--feature')
const rawName = args.string('--name')

if (!feature || !rawName) {
  fail('Debes indicar --feature y --name.')
}

const featureDirectoryName = toKebabCase(feature)
const name = toKebabCase(rawName)
const title = args.string('--title') ?? toTitleCase(name)
const order = Number.parseInt(args.string('--order') ?? '100', 10)

if (!Number.isFinite(order)) {
  fail('El orden de navegación debe ser numérico.')
}

const options = parseOptions(pageOptionsSchema, {
  access: args.string('--access'),
  description: args.string('--description') ?? `Página de ${title}.`,
  name,
  navigation: args.has('--no-navigation')
    ? null
    : { icon: args.string('--icon') ?? 'page.docs', order, section: args.string('--section') ?? 'General' },
  noIndex: args.has('--no-index'),
  permissions: splitList(args.string('--permissions')),
  roles: splitList(args.string('--roles')),
  route: args.string('--route') ?? `/${featureDirectoryName}/${name}`,
  shell: args.string('--shell'),
  title,
})

await runGenerator(workspace => planPage(workspace, featureDirectoryName, options), {
  dryRun: args.has('--dry-run'),
  message: `Página generada: src/features/${featureDirectoryName}/pages/${name}-page.tsx`,
})
