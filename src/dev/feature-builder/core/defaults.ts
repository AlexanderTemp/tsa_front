import { toKebabCase } from '../../form-builder/core/naming'
import type { FeatureOptions, GeneratorBlock, GeneratorBlockKind } from './generator-options'

export function toTitle(name: string) {
  return toKebabCase(name)
    .split('-')
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function follow(current: string, previousDerived: string, nextDerived: string) {
  return current === previousDerived ? nextDerived : current
}

export function createFeatureOptions(name: string): FeatureOptions {
  return {
    access: 'protected',
    action: null,
    name,
    navigation: { order: 100, section: 'General' },
    resource: null,
    permissions: [],
    roles: [],
    route: `/${name}`,
    shell: 'workspace',
    title: toTitle(name),
  }
}

export function renameFeature(feature: FeatureOptions, name: string): FeatureOptions {
  return {
    ...feature,
    name,
    route: follow(feature.route, `/${feature.name}`, `/${name}`),
    title: follow(feature.title, toTitle(feature.name), toTitle(name)),
  }
}

const baseNames: Record<GeneratorBlockKind, string> = {
  action: 'load-datos',
  crud: 'registro',
  modal: 'detalle',
  page: 'resumen',
  resource: 'recurso',
  table: 'listado',
}

function uniqueName(base: string, taken: ReadonlySet<string>) {
  let name = base
  for (let suffix = 2; taken.has(name); suffix += 1) name = `${base}-${suffix}`
  return name
}

export function createBlock(kind: GeneratorBlockKind, feature: string, id: string, takenNames: ReadonlySet<string>): GeneratorBlock {
  const name = uniqueName(baseNames[kind], takenNames)
  const title = toTitle(name)

  switch (kind) {
    case 'page':
      return {
        id,
        kind,
        options: {
          description: `Página de ${title}.`,
          name,
          navigation: { icon: 'page.docs', order: 100, section: 'General' },
          noIndex: false,
          permissions: [],
          roles: [],
          route: `/${feature}/${name}`,
          title,
        },
      }
    case 'crud':
      return {
        id,
        kind,
        options: {
          columns: [],
          endpoint: `/${name}`,
          form: { create: true, name },
          managePermissions: [],
          name,
          page: {
            description: `Administración de ${title}.`,
            navigation: { icon: 'page.docs', order: 100, section: 'General' },
            route: `/${feature}/${name}`,
            title,
          },
          permissions: [],
          roles: [],
          title,
        },
      }
    case 'resource':
      return {
        id,
        kind,
        options: { access: 'protected', actionName: `load-${name}`, modalName: `${name}-details`, name, tableName: name, title },
      }
    case 'action':
      return { id, kind, options: { access: 'protected', name, permissions: [], roles: [] } }
    case 'modal':
      return { id, kind, options: { backdrop: 'blur', name, placement: 'center', presentation: 'drawer', size: 'md', title } }
    case 'table':
      return { id, kind, options: { columns: [], name, title } }
  }
}

export function renameBlock(block: GeneratorBlock, feature: string, name: string): GeneratorBlock {
  const previous = block.options.name
  const title = (value: string) => follow(value, toTitle(previous), toTitle(name))

  switch (block.kind) {
    case 'page': {
      const { options } = block
      return {
        ...block,
        options: {
          ...options,
          description: follow(options.description, `Página de ${toTitle(previous)}.`, `Página de ${toTitle(name)}.`),
          name,
          route: follow(options.route, `/${feature}/${previous}`, `/${feature}/${name}`),
          title: title(options.title),
        },
      }
    }
    case 'crud': {
      const { options } = block
      const page = options.page && {
        ...options.page,
        route: follow(options.page.route, `/${feature}/${previous}`, `/${feature}/${name}`),
        title: title(options.page.title),
      }
      return {
        ...block,
        options: {
          ...options,
          endpoint:
            options.form.create && options.form.optionsProvider ? options.endpoint : follow(options.endpoint, `/${previous}`, `/${name}`),
          form: options.form.create ? { ...options.form, name: follow(options.form.name, previous, name) } : options.form,
          name,
          page,
          title: title(options.title),
        },
      }
    }
    case 'resource': {
      const { options } = block
      return {
        ...block,
        options: {
          ...options,
          actionName: follow(options.actionName, `load-${previous}`, `load-${name}`),
          modalName: follow(options.modalName, `${previous}-details`, `${name}-details`),
          name,
          tableName: follow(options.tableName, previous, name),
          title: title(options.title),
        },
      }
    }
    case 'modal':
    case 'table':
      return { ...block, options: { ...block.options, name, title: title(block.options.title) } } as GeneratorBlock
    case 'action':
      return { ...block, options: { ...block.options, name } }
  }
}

const endpointVerbs: Record<string, string> = { delete: 'delete', patch: 'update', post: 'create', put: 'save' }

const toActionKey = (name: string) => name.replace(/-([a-z0-9])/g, (_, letter: string) => letter.toUpperCase())

export function suggestEndpointActionName(endpoint: string, takenActionKeys: readonly string[]) {
  const [method = 'GET', path = ''] = endpoint.split(' ')
  const segments = path.split('/').filter(Boolean)
  const fixed = segments.filter(segment => !segment.startsWith('{'))
  const verb = endpointVerbs[method.toLowerCase()] ?? (segments.at(-1)?.startsWith('{') ? 'load' : 'list')
  const base = toKebabCase([verb, ...fixed].join('-')).slice(0, 56)
  const taken = new Set(takenActionKeys)

  let name = base
  for (let suffix = 2; taken.has(toActionKey(name)); suffix += 1) name = `${base}-${suffix}`
  return name
}
