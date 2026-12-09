import type { NbasePermission } from '../../../shared/generated/nbase-permissions'
import type { FeatureOptions } from '../../../src/dev/feature-builder/core/generator-options'
import { type AppRoleKey, formatAccessRuleLines } from '../app-roles'
import { resolveAppIconAccessor } from '../icon-catalog'
import { parseRoles, planAction } from './action'
import { GeneratorError } from './errors'
import { singleQuoted, toCamelCase, toPascalCase } from './naming'
import { createPageContentSource, createStarterPageSource, pathsConfigFile } from './page'
import { planResource } from './resource'
import type { GeneratorWorkspace } from './workspace'

type FeatureTemplateOptions = {
  access: FeatureOptions['access']
  createNavigation: boolean
  featureDirectoryName: string
  featureKey: string
  featureName: string
  navigationIconAccessor?: string
  order?: number
  permissions: NbasePermission[]
  roles: AppRoleKey[]
  section?: string
  shell: FeatureOptions['shell']
  title: string
}

function buildPathsEntry(featureKey: string, routePath: string) {
  return `  ${featureKey}: {\n    root: '${singleQuoted(routePath)}',\n  },\n`
}

function updatePathsConfig(currentSource: string, featureKey: string, routePath: string) {
  if (new RegExp(`\\b${featureKey}:\\s*\\{`).test(currentSource)) {
    throw new GeneratorError(`La key "${featureKey}" ya existe en src/shared/config/paths.ts`, 409)
  }

  return currentSource.replace(/\n\} as const\s*$/, `\n${buildPathsEntry(featureKey, routePath)}} as const\n`)
}

function buildManifestTemplate(options: FeatureTemplateOptions) {
  const componentName = `${toPascalCase(options.featureName)}Page`
  const pageFileBaseName = `${options.featureDirectoryName}-page`
  const navigationSection = options.section || 'General'
  const navigationOrder = options.order ?? 100
  const allowedRoles = formatAccessRuleLines(options, '      ')
  const iconLine = options.navigationIconAccessor ? `\n      icon: ${options.navigationIconAccessor},` : ''
  const navigationBlock =
    options.createNavigation && options.shell !== 'none'
      ? `      navigation: {
      id: '${options.featureKey}.root',
      label: '${singleQuoted(options.title)}',
      description: '${singleQuoted(options.title)}.',
      section: '${singleQuoted(navigationSection)}',
      order: ${navigationOrder},${iconLine}
      },
`
      : ''
  const iconImport = options.navigationIconAccessor ? "import { appIcons } from '@/shared/ui/icon/catalog'\n" : ''
  const rolesImport = options.roles.length > 0 ? "import { appRoles } from '@shared/core/roles'\n" : ''

  return `import { defineFeatureManifest } from '@/app/router/feature-manifest'
import { lazyRouteComponent } from '@/app/router/lazy-route'
import { paths } from '@/shared/config/paths'
${rolesImport}${iconImport}
const ${componentName} = lazyRouteComponent(
  () => import('./pages/${pageFileBaseName}'),
  '${componentName}',
  {
    fullScreen: ${options.shell === 'none' ? 'true' : 'false'},
  }
)

const ${options.featureKey}FeatureManifest = defineFeatureManifest({
  feature: '${options.featureDirectoryName}',
  defaults: {
    access: '${options.access}',
    shell: '${options.shell}',
  },
  routes: [
    {
      path: paths.${options.featureKey}.root,
      title: '${singleQuoted(options.title)}',
${options.shell === 'none' ? '' : '      panel: true,\n'}${navigationBlock}${allowedRoles}      element: <${componentName} />,
    },
  ],
})

export default ${options.featureKey}FeatureManifest
`
}

function resolveIcon(icon: string) {
  try {
    return resolveAppIconAccessor(icon).accessor
  } catch (error) {
    throw new GeneratorError(error instanceof Error ? error.message : String(error))
  }
}

const toActionAccess = (access: FeatureOptions['access']) => (access === 'guest' ? 'public' : access)

export function planFeature(workspace: GeneratorWorkspace, options: FeatureOptions) {
  const featureRoot = `src/features/${options.name}`

  if (workspace.exists(featureRoot)) {
    throw new GeneratorError(`La carpeta de la feature ya existe: ${featureRoot}`, 409)
  }

  const roles = parseRoles(options.roles)
  const templateOptions: FeatureTemplateOptions = {
    access: options.access,
    createNavigation: options.navigation !== null,
    featureDirectoryName: options.name,
    featureKey: toCamelCase(options.name),
    featureName: options.name,
    navigationIconAccessor: options.navigation?.icon ? resolveIcon(options.navigation.icon) : undefined,
    order: options.navigation?.order,
    permissions: options.permissions,
    roles,
    section: options.navigation?.section,
    shell: options.shell,
    title: options.title,
  }
  const nextPaths = updatePathsConfig(workspace.read(pathsConfigFile) ?? '', templateOptions.featureKey, options.route)

  workspace.write(`${featureRoot}/manifest.tsx`, buildManifestTemplate(templateOptions))
  workspace.write(pathsConfigFile, nextPaths)

  if (options.action) {
    const access = toActionAccess(options.action.access)
    const isProtected = access === 'protected'
    planAction(workspace, options.name, {
      access,
      name: options.action.name,
      permissions: isProtected ? options.permissions : [],
      roles: isProtected ? roles : [],
    })
  }

  const pageComponentName = `${toPascalCase(options.name)}Page`
  const pageContent = options.resource
    ? planResource(workspace, options.name, {
        access: toActionAccess(options.resource.access),
        actionName: `load-${options.resource.name}`,
        modalName: `${options.resource.name}-details`,
        name: options.resource.name,
        tableName: options.resource.name,
        title: options.resource.title,
      })
    : undefined
  workspace.write(
    `${featureRoot}/pages/${options.name}-page.tsx`,
    pageContent
      ? createPageContentSource(pageComponentName, pageContent)
      : createStarterPageSource(pageComponentName, options.shell === 'none' ? options.title : null)
  )
}
