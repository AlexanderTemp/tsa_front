import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { NbasePermission } from '../shared/generated/nbase-permissions'
import { normalizeFormName } from '../src/dev/form-builder/core/naming'
import { type AppRoleKey, parseAppRoleKeys, parsePermissions } from './_shared/app-roles'
import { fail, highlightPath, printUsage as printCliUsage, printDryRun, success } from './_shared/cli'
import {
  appendActionToClientFile,
  appendActionToContractsFile,
  appendActionToServerFile,
  createClientActionFile,
  createContractsFile,
  createServerActionFile,
} from './_shared/form-action-files'
import { applyFormFiles, parseFormSpec, planFormFiles } from './_shared/form-builder-files'
import { ensureUniqueActionName } from './_shared/generators/action'
import { toCamelCase, toKebabCase, toPascalCase, toTitleCase } from './_shared/generators/naming'
import { applyPlannedFiles, createWorkspace, planChanges, runCodegen } from './_shared/generators/workspace'

type ActionAccess = 'public' | 'protected'

type GenerateFormOptions = {
  access: ActionAccess
  actionName: string
  dryRun: boolean
  featureDirectoryName: string
  featureKey: string
  formName: string
  includeDateField: boolean
  includeFileField: boolean
  permissions: NbasePermission[]
  roles: AppRoleKey[]
  title: string
  withAction: boolean
}

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const repositoryRoot = path.resolve(__dirname, '..')

function printUsage() {
  printCliUsage(`Uso:

bun run generate:form -- --feature dashboard --name incident-report [opciones]
bun run generate:form -- --spec src/features/dashboard/forms/incident-report.form.json [--dry-run]

Opciones:
  --feature <value>    Feature existente. Requerido.
  --name <value>       Nombre base del formulario. Requerido.
  --title <value>      Nombre del formulario en el mensaje de éxito de la action.
  --with-action        Genera también contract + server action + client helper para el submit.
  --action-name <val>  Nombre de la action. Default: submit-<name>.
  --access <value>     public | protected. Default: protected.
  --permissions <csv>  Permisos del backend que exige la action protegida (todos).
  --roles <csv>        Claves de appRoles para la action protegida.
  --with-date          Agrega un DatePicker al scaffold.
  --with-file          Agrega un FormFileField al scaffold.
  --spec <path>        Genera desde un spec del editor de formularios (ignora el resto de opciones).
  --dry-run            Muestra lo que se generaría sin escribir archivos.
`)
}

function getSchemaFileBaseName(formName: string) {
  return `${formName}-form`
}

function getFormSchemaName(formName: string) {
  return `${toCamelCase(formName)}FormSchema`
}

function getFormInputTypeName(formName: string) {
  return `${toPascalCase(formName)}FormInput`
}

function getFormDefaultsName(formName: string) {
  return `${toCamelCase(formName)}FormDefaults`
}

function getCategoryOptionsName(formName: string) {
  return `${toCamelCase(formName)}CategoryOptions`
}

function getVisibilityOptionsName(formName: string) {
  return `${toCamelCase(formName)}VisibilityOptions`
}

function getComponentName(featureDirectoryName: string, formName: string) {
  return `${toPascalCase(featureDirectoryName)}${toPascalCase(formName)}Form`
}

function parseArguments(argv: string[]): GenerateFormOptions {
  const args = new Map<string, string | true>()

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]

    if (!argument.startsWith('--')) {
      continue
    }

    const nextArgument = argv[index + 1]
    if (!nextArgument || nextArgument.startsWith('--')) {
      args.set(argument, true)
      continue
    }

    args.set(argument, nextArgument)
    index += 1
  }

  if (args.has('--help') || args.has('-h')) {
    printUsage()
    process.exit(0)
  }

  const rawFeature = args.get('--feature')
  const rawName = args.get('--name')

  if (typeof rawFeature !== 'string' || typeof rawName !== 'string') {
    printUsage()
    fail('Debes indicar --feature y --name.')
  }

  const featureDirectoryName = toKebabCase(rawFeature)
  const formName = normalizeFormName(rawName)
  const title = typeof args.get('--title') === 'string' ? String(args.get('--title')) : toTitleCase(formName)
  const access = (typeof args.get('--access') === 'string' ? String(args.get('--access')) : 'protected') as ActionAccess

  if (!['public', 'protected'].includes(access)) {
    fail(`Access inválido: ${access}`)
  }

  let roles: AppRoleKey[]
  let permissions: NbasePermission[]
  try {
    roles = parseAppRoleKeys(args.get('--roles'))
    permissions = parsePermissions(args.get('--permissions'))
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error))
  }

  if ((roles.length > 0 || permissions.length > 0) && (!args.has('--with-action') || access === 'public')) {
    fail('--roles y --permissions requieren --with-action y access protected.')
  }

  return {
    access,
    actionName: typeof args.get('--action-name') === 'string' ? toKebabCase(String(args.get('--action-name'))) : `submit-${formName}`,
    dryRun: args.has('--dry-run'),
    featureDirectoryName,
    featureKey: toCamelCase(featureDirectoryName),
    formName,
    includeDateField: args.has('--with-date'),
    includeFileField: args.has('--with-file'),
    permissions,
    roles,
    title,
    withAction: args.has('--with-action'),
  }
}

function ensureFeatureExists(featureDirectoryName: string) {
  const featureRootDirectory = path.join(repositoryRoot, 'src/features', featureDirectoryName)
  const manifestFile = path.join(featureRootDirectory, 'manifest.tsx')

  if (!existsSync(featureRootDirectory) || !existsSync(manifestFile)) {
    fail(`La feature "${featureDirectoryName}" no existe o no tiene manifest.`)
  }
}

function createFormSchemaFile(options: GenerateFormOptions) {
  const formSchemaName = getFormSchemaName(options.formName)
  const formInputTypeName = getFormInputTypeName(options.formName)
  const formDefaultsName = getFormDefaultsName(options.formName)
  const categoryOptionsName = getCategoryOptionsName(options.formName)
  const visibilityOptionsName = getVisibilityOptionsName(options.formName)
  const dateSchemaName = `${toCamelCase(options.formName)}DateValueSchema`

  const imports = ["import { z } from 'zod'"]
  if (options.includeFileField) {
    imports.push("import { defaultFilesSchema } from '../core/file.schema'")
  }
  if (options.includeDateField) {
    imports.push("import type { DateValue } from 'react-aria-components'")
  }

  return `${imports.join('\n')}

const categoryValues = ['general', 'priority', 'restricted'] as const
const visibilityValues = ['internal', 'team', 'public'] as const

${options.includeDateField ? `const ${dateSchemaName} = z.custom<DateValue>(value => typeof value === 'object' && value !== null)\n` : ''}export const ${formSchemaName} = z.object({
  title: z.string().trim().min(3, 'El título es obligatorio').max(80, 'El título es demasiado largo'),
  description: z.string().trim().max(240, 'La descripción es demasiado larga'),
  category: z.enum(categoryValues),
  visibility: z.enum(visibilityValues),
  notifyTeam: z.boolean(),
  isEnabled: z.boolean(),
${options.includeDateField ? `  scheduledAt: ${dateSchemaName}.nullable(),\n` : ''}${options.includeFileField ? `  attachments: defaultFilesSchema,\n` : ''}})

export type ${formInputTypeName} = z.infer<typeof ${formSchemaName}>

export const ${formDefaultsName}: ${formInputTypeName} = {
  title: '',
  description: '',
  category: 'general',
  visibility: 'team',
  notifyTeam: false,
  isEnabled: true,
${options.includeDateField ? '  scheduledAt: null,\n' : ''}${options.includeFileField ? '  attachments: [],\n' : ''}}

export const ${categoryOptionsName} = [
  {
    id: 'general',
    label: 'General',
    description: 'Flujo estándar para la mayoría de formularios.',
  },
  {
    id: 'priority',
    label: 'Prioritario',
    description: 'Para registros que requieren atención rápida.',
  },
  {
    id: 'restricted',
    label: 'Restringido',
    description: 'Desactiva las notificaciones como ejemplo de efecto secundario.',
  },
] as const

export const ${visibilityOptionsName} = [
  {
    value: 'internal',
    label: 'Interno',
    description: 'Visible solo para el equipo interno.',
  },
  {
    value: 'team',
    label: 'Equipo',
    description: 'Compartido con el grupo de trabajo.',
  },
  {
    value: 'public',
    label: 'Público',
    description: 'Puede mostrarse fuera del equipo principal.',
  },
] as const
`
}

function createFormComponentFile(options: GenerateFormOptions) {
  const componentName = getComponentName(options.featureDirectoryName, options.formName)
  const componentPropsName = `${componentName}Props`
  const formInputTypeName = getFormInputTypeName(options.formName)
  const formSchemaName = getFormSchemaName(options.formName)
  const formDefaultsName = getFormDefaultsName(options.formName)
  const categoryOptionsName = getCategoryOptionsName(options.formName)
  const visibilityOptionsName = getVisibilityOptionsName(options.formName)
  const schemaFileBaseName = getSchemaFileBaseName(options.formName)
  const actionHelperName = `${toCamelCase(options.actionName)}Action`
  const submitActionPropLine = options.withAction
    ? `  submitAction?: AppFormProps<${formInputTypeName}>['submitAction']`
    : `  submitAction: AppFormProps<${formInputTypeName}>['submitAction']`
  const resolvedSubmitActionBlock = options.withAction
    ? `  const resolvedSubmitAction: AppFormProps<${formInputTypeName}>['submitAction'] =
    submitAction ?? (values => ${actionHelperName}(values))

`
    : ''
  const submitActionValue = options.withAction ? 'resolvedSubmitAction' : 'submitAction'
  const formImportsBlock = [
    ...(options.includeFileField
      ? ["import { DEFAULT_FILE_ACCEPT, DEFAULT_FILE_MAX_COUNT, DEFAULT_FILE_MAX_SIZE_BYTES } from '@shared/schemas/core/file.schema'"]
      : []),
    "import type { AppFormProps } from '@/shared/ui/form/app-form'",
    "import { AppForm } from '@/shared/ui/form/app-form'",
    "import { FormCheckbox } from '@/shared/ui/form/form-checkbox'",
    ...(options.includeFileField ? ["import { FormFileField } from '@/shared/ui/form/form-file-field'"] : []),
    ...(options.includeDateField ? ["import { FormDatePicker } from '@/shared/ui/form/form-date-picker'"] : []),
    "import { FormRadioGroup } from '@/shared/ui/form/form-radio-group'",
    "import { FormSelect } from '@/shared/ui/form/form-select'",
    "import { FormSubmitButton } from '@/shared/ui/form/form-submit-button'",
    "import { FormSwitch } from '@/shared/ui/form/form-switch'",
    "import { FormTextArea } from '@/shared/ui/form/form-text-area'",
    "import { FormTextField } from '@/shared/ui/form/form-text-field'",
  ]

  return `import { Alert, Button, ButtonGroup } from '@heroui/react'
${formImportsBlock.join('\n')}
import type { ${formInputTypeName} } from '@shared/schemas/${options.featureDirectoryName}/${schemaFileBaseName}.schema'
import {
  ${categoryOptionsName},
  ${formDefaultsName},
  ${formSchemaName},
  ${visibilityOptionsName},
} from '@shared/schemas/${options.featureDirectoryName}/${schemaFileBaseName}.schema'
${options.withAction ? `import { ${actionHelperName} } from '../lib/${options.featureDirectoryName}.actions'\n` : ''}
/** @public */
export type ${componentPropsName} = {
  defaultValues?: Partial<${formInputTypeName}>
  onCancel?: () => void
  onSubmitted?: () => void
${submitActionPropLine}
  submitLabel?: string
}

export function ${componentName}({
  defaultValues,
  onCancel,
  onSubmitted,
  submitAction,
  submitLabel = 'Guardar cambios',
}: ${componentPropsName}) {
  const resolvedDefaultValues: ${formInputTypeName} = {
    ...${formDefaultsName},
    ...defaultValues,
  }

${resolvedSubmitActionBlock}  return (
    <AppForm<${formInputTypeName}>
      defaultValues={resolvedDefaultValues}
      onSuccess={() => {
        onSubmitted?.()
      }}
      schema={${formSchemaName}}
      submitAction={${submitActionValue}}
    >
      {({ state }) => {
        return (
          <div className="flex flex-col gap-4">
            {state ? (
              <Alert status={state.status === 'success' ? 'success' : 'danger'}>
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Title>{state.status === 'success' ? 'Formulario enviado' : 'No se pudo enviar'}</Alert.Title>
                  <Alert.Description>{state.message || 'La operación terminó sin mensajes adicionales.'}</Alert.Description>
                </Alert.Content>
              </Alert>
            ) : null}

            <FormTextField<${formInputTypeName}>
              inputProps={{
                placeholder: 'Escribe un título claro',
              }}
              label="Título"
              name="title"
              normalize={value => value.replace(/\\s+/g, ' ').trim()}
              textFieldProps={{
                fullWidth: true,
              }}
            />

            <FormSelect<${formInputTypeName}>
              description="La categoría restringida desactiva las notificaciones."
              label="Categoría"
              name="category"
              onValueChange={(value, helpers) => {
                if (value !== 'restricted') {
                  return
                }

                helpers.form.setValue('notifyTeam', false, {
                  shouldDirty: true,
                  shouldTouch: true,
                  shouldValidate: true,
                })
              }}
              options={[...${categoryOptionsName}]}
            />

            <FormTextArea<${formInputTypeName}>
              label="Descripción"
              name="description"
              textAreaProps={{
                placeholder: 'Resume el propósito del registro.',
                rows: 4,
              }}
              textFieldProps={{
                fullWidth: true,
              }}
            />

            <FormRadioGroup<${formInputTypeName}>
              description="Define quién puede ver el registro."
              label="Visibilidad"
              name="visibility"
              options={[...${visibilityOptionsName}]}
            />

            <div className="flex flex-col gap-4">
              <FormCheckbox<${formInputTypeName}>
                description="Envía un aviso al equipo al guardar."
                label="Notificar al equipo"
                name="notifyTeam"
              />

              <FormSwitch<${formInputTypeName}>
                description="Permite desactivar el flujo sin eliminar el registro."
                label="Flujo habilitado"
                name="isEnabled"
              />
            </div>

${
  options.includeFileField
    ? `                <FormFileField<${formInputTypeName}>
              accept={DEFAULT_FILE_ACCEPT}
              description="Adjunta hasta 3 archivos."
              label="Adjuntos"
              maxFiles={DEFAULT_FILE_MAX_COUNT}
              maxSize={DEFAULT_FILE_MAX_SIZE_BYTES}
              multiple
              name="attachments"
            />

`
    : ''
}${
  options.includeDateField
    ? `                <FormDatePicker<${formInputTypeName}>
              description="Fecha opcional de programación."
              label="Programado para"
              name="scheduledAt"
            />

`
    : ''
}                <ButtonGroup>
              {onCancel ? (
                <Button onPress={onCancel} variant="secondary">
                  Cancelar
                </Button>
              ) : null}
              <FormSubmitButton>{submitLabel}</FormSubmitButton>
            </ButtonGroup>
          </div>
        )
      }}
    </AppForm>
  )
}
`
}

function generateFromSpec(specPath: string, dryRun: boolean) {
  const spec = parseFormSpec(JSON.parse(readFileSync(path.resolve(repositoryRoot, specPath), 'utf8')))
  const plan = planFormFiles(repositoryRoot, spec)

  for (const note of plan.notes) {
    console.info(note)
  }

  if (dryRun) {
    printDryRun(plan.files.filter(file => file.status !== 'unchanged').map(file => `${file.path} (${file.status})`))
    return
  }

  const expectedHashes = Object.fromEntries(plan.files.map(file => [file.path, file.beforeHash]))
  const { written } = applyFormFiles(repositoryRoot, spec, expectedHashes)
  success(
    written.length > 0
      ? `Archivos generados: ${written.map(highlightPath).join(', ')}`
      : 'Sin cambios: los archivos ya coinciden con el spec.'
  )
}

async function main() {
  const specIndex = process.argv.indexOf('--spec')

  if (specIndex !== -1) {
    const specPath = process.argv[specIndex + 1]

    if (!specPath || specPath.startsWith('--')) {
      fail('Indica la ruta del spec: --spec <path>.')
    }

    generateFromSpec(specPath, process.argv.includes('--dry-run'))
    return
  }

  const options = parseArguments(process.argv.slice(2))
  ensureFeatureExists(options.featureDirectoryName)

  const componentsDirectory = path.join(repositoryRoot, 'src/features', options.featureDirectoryName, 'components')
  const schemaDirectory = path.join(repositoryRoot, 'shared/schemas', options.featureDirectoryName)
  const schemaFileBaseName = getSchemaFileBaseName(options.formName)
  const componentFile = path.join(componentsDirectory, `${options.formName}-form.tsx`)
  const schemaFile = path.join(schemaDirectory, `${schemaFileBaseName}.schema.ts`)
  const specFile = path.join(repositoryRoot, 'src/features', options.featureDirectoryName, 'forms', `${options.formName}.form.json`)

  if (existsSync(componentFile)) {
    fail(`El formulario ya existe: ${path.relative(repositoryRoot, componentFile)}`)
  }

  if (existsSync(schemaFile)) {
    fail(`El schema del formulario ya existe: ${path.relative(repositoryRoot, schemaFile)}`)
  }

  if (existsSync(specFile)) {
    fail(`El spec del formulario ya existe: ${path.relative(repositoryRoot, specFile)}. Genera con --spec.`)
  }

  let contractsFile = ''
  let serverFile = ''
  let clientFile = ''
  const workspace = createWorkspace(repositoryRoot)
  const relativePath = (file: string) => path.relative(repositoryRoot, file)

  workspace.write(relativePath(schemaFile), createFormSchemaFile(options))
  workspace.write(relativePath(componentFile), createFormComponentFile(options))

  if (options.withAction) {
    contractsFile = path.join(repositoryRoot, 'shared/contracts', `${options.featureDirectoryName}.contracts.ts`)
    serverFile = path.join(repositoryRoot, 'server/actions', options.featureDirectoryName, `${options.featureDirectoryName}.actions.ts`)
    clientFile = path.join(
      repositoryRoot,
      'src/features',
      options.featureDirectoryName,
      'lib',
      `${options.featureDirectoryName}.actions.ts`
    )

    ensureUniqueActionName(workspace, `${options.featureKey}.${toCamelCase(options.actionName)}`)

    const contractsPath = relativePath(contractsFile)
    const serverPath = relativePath(serverFile)
    const clientPath = relativePath(clientFile)
    const contracts = workspace.read(contractsPath)
    const server = workspace.read(serverPath)
    const client = workspace.read(clientPath)

    workspace.write(contractsPath, contracts === null ? createContractsFile(options) : appendActionToContractsFile(contracts, options))
    workspace.write(serverPath, server === null ? createServerActionFile(options) : appendActionToServerFile(server, options))
    workspace.write(clientPath, client === null ? createClientActionFile(options) : appendActionToClientFile(client, options))
  }

  const changes = workspace.changes()
  if (options.dryRun) {
    printDryRun(changes.map(change => change.path))
    return
  }

  const { files } = await planChanges(repositoryRoot, changes)
  applyPlannedFiles(repositoryRoot, files, Object.fromEntries(files.map(file => [file.path, file.beforeHash])))

  if (options.withAction) {
    runCodegen(repositoryRoot, 'inherit')
  }

  success(`Formulario generado: ${highlightPath(path.relative(repositoryRoot, componentFile))}`)
}

await main().catch(error => fail(error instanceof Error ? error.message : String(error)))
