import type { NbasePermission } from '../../../shared/generated/nbase-permissions'
import type { PageOptions } from '../../../src/dev/feature-builder/core/generator-options'
import { jsxTextAttribute } from '../../../src/dev/form-builder/core/source-literals'
import { type AppRoleKey, formatAccessRuleLines } from '../app-roles'
import { resolveAppIconAccessor } from '../icon-catalog'
import { ensureFeatureExists, parseRoles } from './action'
import { GeneratorError } from './errors'
import { singleQuoted, toCamelCase, toPascalCase } from './naming'
import type { GeneratorWorkspace } from './workspace'

type PageTemplateOptions = {
  access?: PageOptions['access']
  createNavigation: boolean
  description: string
  featureDirectoryName: string
  featureKey: string
  /** La ruta declara `panel: true`: el shell muestra el título y la descripción como encabezado de la página. */
  hasPanel: boolean
  iconAccessor?: string
  name: string
  noIndex: boolean
  order: number
  permissions: NbasePermission[]
  roles: AppRoleKey[]
  routePath: string
  section: string
  shell?: PageOptions['shell']
  title: string
}

export const pathsConfigFile = 'src/shared/config/paths.ts'

function findClosingToken(source: string, openingIndex: number, openingToken: string, closingToken: string) {
  let depth = 0

  for (let index = openingIndex; index < source.length; index += 1) {
    if (source[index] === openingToken) {
      depth += 1
    } else if (source[index] === closingToken) {
      depth -= 1
      if (depth === 0) {
        return index
      }
    }
  }

  return -1
}

type PathsTarget = { accessor: string; file: string; indent: string; marker: RegExp }

function resolvePathsTarget(workspace: GeneratorWorkspace, featureDirectoryName: string, featureKey: string): PathsTarget {
  const localFile = `src/features/${featureDirectoryName}/paths.ts`
  const localName = `${featureKey}Paths`

  if (workspace.read(localFile)?.includes(`export const ${localName} = {`)) {
    return { accessor: localName, file: localFile, indent: '  ', marker: new RegExp(`export const ${localName} = \\{`) }
  }

  return { accessor: `paths.${featureKey}`, file: pathsConfigFile, indent: '    ', marker: new RegExp(`\\b${featureKey}:\\s*\\{`) }
}

function updatePathsConfig(source: string, target: PathsTarget, options: PageTemplateOptions) {
  const featureMarker = target.marker.exec(source)
  if (!featureMarker) {
    throw new GeneratorError(`La feature "${options.featureKey}" no existe en ${target.file}.`, 409)
  }

  const pageKey = toCamelCase(options.name)
  const openingBrace = source.indexOf('{', featureMarker.index)
  const closingBrace = findClosingToken(source, openingBrace, '{', '}')
  if (closingBrace === -1) {
    throw new GeneratorError('No se pudo determinar el bloque de rutas de la feature.')
  }

  const featureBlock = source.slice(openingBrace, closingBrace)
  if (new RegExp(`\\b${pageKey}:`).test(featureBlock)) {
    throw new GeneratorError(`La ruta ${target.accessor}.${pageKey} ya existe.`)
  }

  return `${source.slice(0, closingBrace)}${target.indent}${pageKey}: '${singleQuoted(options.routePath)}',\n${source.slice(closingBrace)}`
}

export function createStarterPageSource(componentName: string, fallbackTitle: string | null) {
  return `import { SectionCard } from '@/shared/ui/section-card'

export function ${componentName}() {
  return (
    <SectionCard
      description="Reemplazar este bloque con el contenido de la página: una tabla (generate:table), un formulario (editor de formularios) o un CRUD (generate:crud)."
      ${jsxTextAttribute('title', fallbackTitle ?? 'Primeros pasos')}
    />
  )
}
`
}

export type PageContent = { imports: string[]; jsx: string }

export function createPageContentSource(componentName: string, content: PageContent) {
  return `${content.imports.join('\n')}

export function ${componentName}() {
  return ${content.jsx}
}
`
}

function createPageTemplate(options: PageTemplateOptions, content?: PageContent) {
  const componentName = `${toPascalCase(options.featureDirectoryName)}${toPascalCase(options.name)}Page`
  return content
    ? createPageContentSource(componentName, content)
    : createStarterPageSource(componentName, options.hasPanel ? null : options.title)
}

function updateManifest(source: string, options: PageTemplateOptions, pathsAccessor: string) {
  const manifestMarker = `const ${options.featureKey}FeatureManifest = defineFeatureManifest({`
  const manifestIndex = source.indexOf(manifestMarker)
  if (manifestIndex === -1) {
    throw new GeneratorError(`El manifest de "${options.featureDirectoryName}" no usa la estructura esperada.`)
  }

  const componentName = `${toPascalCase(options.featureDirectoryName)}${toPascalCase(options.name)}Page`
  if (source.includes(`const ${componentName} =`) || source.includes(`path: ${pathsAccessor}.${toCamelCase(options.name)},`)) {
    throw new GeneratorError(`La página "${options.name}" ya está registrada en el manifest.`)
  }

  const lazyDeclaration = `const ${componentName} = lazyRouteComponent(
  () => import('./pages/${options.name}-page'),
  '${componentName}',
  { fullScreen: ${options.shell === 'none' ? 'true' : 'false'} }
)

`
  let nextSource = `${source.slice(0, manifestIndex)}${lazyDeclaration}${source.slice(manifestIndex)}`

  if (options.createNavigation && !nextSource.includes("import { appIcons } from '@/shared/ui/icon/catalog'")) {
    nextSource = `import { appIcons } from '@/shared/ui/icon/catalog'\n${nextSource}`
  }

  if (options.roles.length > 0 && !nextSource.includes("import { appRoles } from '@shared/core/roles'")) {
    nextSource = `import { appRoles } from '@shared/core/roles'\n${nextSource}`
  }

  const routesEndMarker = '\n  ],\n})'
  const routesEndIndex = nextSource.lastIndexOf(routesEndMarker)
  if (routesEndIndex === -1) {
    throw new GeneratorError('No se pudo encontrar el cierre de routes en el manifest.')
  }

  const navigation = options.createNavigation
    ? `      navigation: {
        id: '${options.featureKey}.${toCamelCase(options.name)}',
        label: '${singleQuoted(options.title)}',
        description: '${singleQuoted(options.description)}',
        icon: ${options.iconAccessor},
        section: '${singleQuoted(options.section)}',
        order: ${options.order},
        matchMode: 'exact',
      },
`
    : ''
  const route = `    {
      path: ${pathsAccessor}.${toCamelCase(options.name)},
      title: '${singleQuoted(options.title)}',
      description: '${singleQuoted(options.description)}',
${options.access ? `      access: '${options.access}',\n` : ''}${options.shell ? `      shell: '${options.shell}',\n` : ''}${formatAccessRuleLines(options, '      ')}${options.noIndex ? '      noIndex: true,\n' : ''}${options.hasPanel ? '      panel: true,\n' : ''}${navigation}      element: <${componentName} />,
    },`

  return `${nextSource.slice(0, routesEndIndex)}\n${route}${nextSource.slice(routesEndIndex)}`
}

function resolveIcon(icon: string) {
  try {
    return resolveAppIconAccessor(icon).accessor
  } catch (error) {
    throw new GeneratorError(error instanceof Error ? error.message : String(error))
  }
}

export function planPage(workspace: GeneratorWorkspace, featureDirectoryName: string, options: PageOptions, content?: PageContent) {
  ensureFeatureExists(workspace, featureDirectoryName)
  const manifestFile = `src/features/${featureDirectoryName}/manifest.tsx`
  const pageFile = `src/features/${featureDirectoryName}/pages/${options.name}-page.tsx`

  if (workspace.exists(pageFile)) {
    throw new GeneratorError(`La página ya existe: ${pageFile}`, 409)
  }

  const templateOptions: PageTemplateOptions = {
    access: options.access,
    createNavigation: options.navigation !== null,
    description: options.description,
    featureDirectoryName,
    featureKey: toCamelCase(featureDirectoryName),
    hasPanel: options.shell !== 'none',
    iconAccessor: options.navigation ? resolveIcon(options.navigation.icon ?? 'page.docs') : undefined,
    name: options.name,
    noIndex: options.noIndex,
    order: options.navigation?.order ?? 100,
    permissions: options.permissions,
    roles: parseRoles(options.roles),
    routePath: options.route,
    section: options.navigation?.section ?? 'General',
    shell: options.shell,
    title: options.title,
  }
  const pathsTarget = resolvePathsTarget(workspace, featureDirectoryName, templateOptions.featureKey)
  const nextPaths = updatePathsConfig(workspace.read(pathsTarget.file) ?? '', pathsTarget, templateOptions)
  const nextManifest = updateManifest(workspace.read(manifestFile) ?? '', templateOptions, pathsTarget.accessor)

  workspace.write(pageFile, createPageTemplate(templateOptions, content))
  workspace.write(pathsTarget.file, nextPaths)
  workspace.write(manifestFile, nextManifest)
}
