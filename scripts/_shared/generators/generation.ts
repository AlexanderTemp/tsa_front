import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import type { FeatureBuilderProject, FeatureSummary, GenerationRequest } from '../../../src/dev/feature-builder/core/generator-options'
import { getFields, screenOptionFieldNames } from '../../../src/dev/form-builder/core/form-spec'
import { getFormNames } from '../../../src/dev/form-builder/core/naming'
import { listFeatures, listFormSummaries } from '../form-builder-files'
import { crudBodyFields, describeListEndpoint, listCrudResources, listNbaseEndpoints, readNbaseContract } from '../nbase-endpoints'
import { contractFormFields } from '../nbase-form-fields'
import { scanActionEndpoints } from '../nbase-operations'
import { planAction } from './action'
import { crudFormBody, planCrud } from './crud'
import { GeneratorError } from './errors'
import { planFeature } from './feature'
import { planModal } from './modal'
import { toCamelCase } from './naming'
import { planPage } from './page'
import { planResource } from './resource'
import { planTable } from './table'
import type { GeneratorWorkspace } from './workspace'

const blockLabels = { action: 'Action', crud: 'CRUD', modal: 'Modal', page: 'Página', resource: 'Recurso', table: 'Tabla' } as const

export function planGeneration(workspace: GeneratorWorkspace, request: GenerationRequest) {
  if (request.feature) {
    planFeature(workspace, request.feature)
  }

  // Una tabla puede usar una action de un bloque de la misma generación, aunque el bloque vaya después.
  const pendingEndpoints = new Map(
    request.blocks.flatMap(block =>
      block.kind === 'action' && block.options.endpoint ? [[toCamelCase(block.options.name), block.options.endpoint]] : []
    )
  )

  for (const block of request.blocks) {
    try {
      switch (block.kind) {
        case 'page':
          planPage(workspace, request.target, block.options)
          break
        case 'crud':
          planCrud(workspace, request.target, block.options)
          break
        case 'resource':
          planResource(workspace, request.target, block.options)
          break
        case 'action':
          planAction(workspace, request.target, block.options)
          break
        case 'modal':
          planModal(workspace, request.target, block.options)
          break
        case 'table':
          planTable(workspace, request.target, block.options, pendingEndpoints)
          break
      }
    } catch (error) {
      if (!(error instanceof GeneratorError)) throw error
      throw new GeneratorError(`${blockLabels[block.kind]} "${block.options.name}": ${error.message}`, error.status)
    }
  }
}

function countFiles(directory: string, pattern: RegExp) {
  return existsSync(directory) ? readdirSync(directory).filter(file => pattern.test(file)).length : 0
}

function readManifest(source: string) {
  const literal = (key: string) => new RegExp(`\\b${key}:\\s*'([^']*)'`).exec(source)?.[1] ?? null
  return { access: literal('access'), shell: literal('shell'), title: literal('title') }
}

export function listFeatureProject(repositoryRoot: string): FeatureBuilderProject {
  const forms = listFormSummaries(repositoryRoot)
  const pathsSource = readFileSync(path.join(repositoryRoot, 'src/shared/config/paths.ts'), 'utf8')
  const sections = new Set<string>()

  const features = listFeatures(repositoryRoot).map((name): FeatureSummary => {
    const root = path.join(repositoryRoot, 'src/features', name)
    const manifest = readFileSync(path.join(root, 'manifest.tsx'), 'utf8')
    for (const match of manifest.matchAll(/\bsection:\s*'([^']+)'/g)) sections.add(match[1])
    const featureKey = name.replace(/-([a-z0-9])/g, (_, letter: string) => letter.toUpperCase())
    const route = new RegExp(`\\b${featureKey}:\\s*\\{[^}]*?root:\\s*'([^']+)'`, 's').exec(pathsSource)?.[1] ?? null

    return {
      ...readManifest(manifest),
      components: countFiles(path.join(root, 'components'), /\.tsx$/),
      forms: forms
        .filter(form => form.feature === name && form.spec)
        .map(form => {
          const spec = form.spec as NonNullable<typeof form.spec>
          const fields = getFields(spec)
          return {
            fields: fields.map(field => ({
              kind: field.kind,
              label: field.label,
              name: field.name,
            })),
            generated: existsSync(path.join(repositoryRoot, getFormNames(spec).paths.component)),
            name: form.name,
            optionFields: screenOptionFieldNames(fields),
            title: spec.title,
          }
        }),
      modals: countFiles(path.join(root, 'modals'), /\.modal\.tsx$/),
      name,
      pages: countFiles(path.join(root, 'pages'), /\.tsx$/),
      route,
    }
  })

  const contractsDirectory = path.join(repositoryRoot, 'shared/contracts')
  const actionKeys = readdirSync(contractsDirectory).flatMap(file =>
    [...readFileSync(path.join(contractsDirectory, file), 'utf8').matchAll(/^\s+(\w+): define(?:Protected|Public)ActionContract\(/gm)].map(
      match => match[1] ?? ''
    )
  )

  const contract = readNbaseContract(repositoryRoot)
  const listActions = features.flatMap(({ name }) => {
    const serverFile = `server/actions/${name}/${name}.actions.ts`
    const filePath = path.join(repositoryRoot, serverFile)
    if (!existsSync(filePath)) return []
    return [...scanActionEndpoints(serverFile, readFileSync(filePath, 'utf8'))].flatMap(([key, [endpoint, ...others]]) =>
      endpoint && others.length === 0 && describeListEndpoint(contract, endpoint) ? [{ endpoint, feature: name, key }] : []
    )
  })

  return {
    actionKeys,
    crudResources: listCrudResources(contract).map(resource => ({
      activation: resource.activation,
      columns: resource.columns.map(({ label, name }) => ({ label, name })),
      create: resource.create,
      formOptionFields: screenOptionFieldNames(contractFormFields(crudBodyFields(crudFormBody(resource))).fields),
      path: resource.path,
      remove: resource.remove,
      update: resource.update,
    })),
    endpoints: listNbaseEndpoints(repositoryRoot),
    features,
    listActions,
    sections: [...sections].sort((left, right) => left.localeCompare(right, 'es')),
  }
}
