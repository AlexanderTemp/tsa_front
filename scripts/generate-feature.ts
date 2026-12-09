import { featureOptionsSchema } from '../src/dev/feature-builder/core/generator-options'
import { fail } from './_shared/cli'
import { parseCliArguments, parseOptions, runGenerator, splitList } from './_shared/generators/cli'
import { planFeature } from './_shared/generators/feature'
import { toKebabCase, toTitleCase } from './_shared/generators/naming'

const usage = `Uso:

bun run generate:feature -- --name user-settings [opciones]

Opciones:
  --name <value>       Nombre de la feature. Requerido.
  --title <value>      Título de la ruta y página.
  --route <value>      Ruta absoluta. Ej: /settings.
  --access <value>     public | guest | protected. Default: protected.
  --shell <value>      none | workspace | settings. Default: depende del access.
  --navigation         Fuerza crear item de navegación del shell.
  --no-navigation      No crea item de navegación del shell.
  --with-action        Genera schema + contract + server action + client helper.
  --action-name <val>  Nombre base de la action. Default: load-overview.
  --action-access      public | guest | protected. Default: hereda de --access.
  --with-resource      Integra en la página inicial el recurso con action, modal y tabla.
  --resource-name      Nombre base del recurso. Default: igual a la feature.
  --resource-title     Título visible del recurso. Default: igual al title de la feature.
  --resource-access    public | guest | protected. Default: hereda de --access.
  --section <value>    Sección de navegación. Default: General.
  --order <value>      Orden numérico de navegación. Default: 100.
  --icon <value>       Ruta del icono en appIcons. Ej: page.dashboard.
  --permissions <csv>  Permisos del backend que exige la feature (todos), separados por coma.
  --roles <csv>        Claves de appRoles separadas por coma.
  --dry-run            Muestra los cambios sin escribir archivos.
`

const args = parseCliArguments(process.argv.slice(2), usage)

if (args.has('--navigation') && args.has('--no-navigation')) {
  fail('No puedes usar --navigation y --no-navigation al mismo tiempo.')
}

const rawName = args.string('--name')?.trim()

if (!rawName) {
  fail('Debes indicar --name para generar la feature.')
}

const name = toKebabCase(rawName)
const title = args.string('--title') ?? toTitleCase(rawName)
const access = args.string('--access') ?? 'protected'
const shell = args.string('--shell') ?? (access === 'protected' ? 'workspace' : 'none')
const defaultActionAccess = access === 'guest' ? 'public' : access
const navigation = args.has('--navigation') || (shell !== 'none' && !args.has('--no-navigation'))
const icon = args.string('--icon')

if (icon && !navigation) {
  fail('No puedes usar --icon cuando la feature no crea item de navegación. Elimina --icon o habilita navegación.')
}

const order = Number.parseInt(args.string('--order') ?? '', 10)
const resourceName = toKebabCase(args.string('--resource-name') ?? rawName)

const options = parseOptions(featureOptionsSchema, {
  access,
  action: args.has('--with-action')
    ? { access: args.string('--action-access') ?? defaultActionAccess, name: toKebabCase(args.string('--action-name') ?? 'load-overview') }
    : null,
  name,
  navigation: navigation ? { icon, order: Number.isNaN(order) ? 100 : order, section: args.string('--section') ?? 'General' } : null,
  resource: args.has('--with-resource')
    ? {
        access: args.string('--resource-access') ?? defaultActionAccess,
        name: resourceName,
        title: args.string('--resource-title') ?? title,
      }
    : null,
  permissions: splitList(args.string('--permissions')),
  roles: splitList(args.string('--roles')),
  route: args.string('--route') ?? `/${name}`,
  shell,
  title,
})

await runGenerator(workspace => planFeature(workspace, options), {
  dryRun: args.has('--dry-run'),
  message: `Feature generada: src/features/${name}`,
})
