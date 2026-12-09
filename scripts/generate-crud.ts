import { crudOptionsSchema } from '../src/dev/feature-builder/core/generator-options'
import { fail } from './_shared/cli'
import { parseCliArguments, parseOptions, runGenerator, splitList } from './_shared/generators/cli'
import { planCrud } from './_shared/generators/crud'
import { toKebabCase, toTitleCase } from './_shared/generators/naming'

const usage = `Uso:

bun run generate:crud -- --feature catalog --name product [opciones]

Opciones:
  --feature <value>    Feature existente. Requerido.
  --name <value>       Nombre singular del recurso. Requerido.
  --title <value>      Título visible. Default: deriva de --name.
  --endpoint <value>   Recurso del contrato de NBase con listado paginado, como /parameters. Se generan alta
                       (POST), edición (PATCH) y eliminación (DELETE) si el contrato las publica. Default: /<name>.
  --form <value>       Formulario del editor con los campos (src/features/<feature>/forms/<value>.form.json).
                       Sus campos deben existir en el cuerpo del alta o de la edición del contrato. Sin --form
                       se genera uno base con los campos del cuerpo del alta (o de la edición).
  --form-options <module>
                       Módulo de la feature, por ejemplo lib/product-options.ts, que exporta por defecto
                       la función que carga las opciones. Si se omite, se busca lib/<formulario>-options.ts
                       y luego el proveedor del recurso en scripts/crud-option-providers.json.
  --columns <csv>      Campos de la fila del listado que se muestran en la tabla. Default: los tres primeros.
  --with-page          Crea una página /<feature>/<name> con el CRUD y un item de navegación.
  --section <value>    Sección de navegación de la página. Default: General.
  --icon <value>       Ícono de la página, ruta dentro de appIcons. Default: page.docs.
  --permissions <csv>  Permisos del backend para consultar: la página y la carga de la tabla (todos).
  --manage-permissions <csv>
                       Permisos para crear, editar, activar y eliminar (todos). La tabla oculta "Agregar" y el
                       menú de cada fila a quien no los tiene. Default: los de --permissions.
  --roles <csv>        Claves de appRoles para la página y todas las acciones del CRUD.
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
const formName = args.string('--form')
const optionsProvider = args.string('--form-options')

if (args.has('--form-options') && !optionsProvider) {
  fail('Debes indicar un módulo para --form-options, por ejemplo lib/product-options.ts.')
}

const options = parseOptions(crudOptionsSchema, {
  columns: splitList(args.string('--columns')),
  endpoint: args.string('--endpoint') ?? `/${name}`,
  form: { create: !formName, name: formName ? toKebabCase(formName) : name, optionsProvider },
  managePermissions: splitList(args.string('--manage-permissions')),
  name,
  page: args.has('--with-page')
    ? {
        description: `Administración de ${title}.`,
        navigation: { icon: args.string('--icon') ?? 'page.docs', order: 100, section: args.string('--section') ?? 'General' },
        route: `/${featureDirectoryName}/${name}`,
        title,
      }
    : null,
  permissions: splitList(args.string('--permissions')),
  roles: splitList(args.string('--roles')),
  title,
})

await runGenerator(workspace => planCrud(workspace, featureDirectoryName, options), {
  dryRun: args.has('--dry-run'),
  message: `CRUD generado: src/features/${featureDirectoryName}/components/${name}-table.tsx`,
})
