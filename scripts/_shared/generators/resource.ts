import type { PageOptions, ResourceOptions } from '../../../src/dev/feature-builder/core/generator-options'
import { ensureFeatureExists, planAction } from './action'
import { GeneratorError } from './errors'
import { planModal } from './modal'
import { singleQuoted, toCamelCase, toPascalCase } from './naming'
import { planPage } from './page'
import { planTable } from './table'
import type { GeneratorWorkspace } from './workspace'

type ResourceTemplateOptions = ResourceOptions & {
  featureDirectoryName: string
  workspaceComponentName: string
}

function createWorkspaceTemplate(options: ResourceTemplateOptions) {
  const featurePascal = toPascalCase(options.featureDirectoryName)
  const tableComponentName = `${featurePascal}${toPascalCase(options.tableName)}Table`
  const actionHelperName = `${toCamelCase(options.actionName)}Action`
  const openModalHelperName = `open${featurePascal}${toPascalCase(options.modalName)}Modal`

  return `import { Button } from '@heroui/react'
import { useState } from 'react'
import { appToast } from '@/shared/ui/toast/app-toast'
import { ${actionHelperName} } from '../lib/${options.featureDirectoryName}.actions'
import { ${openModalHelperName} } from '../modals/${options.modalName}.modal'
import { ${tableComponentName} } from './${options.tableName}-table'

export function ${options.workspaceComponentName}() {
  const [isRunning, setIsRunning] = useState(false)

  const runAction = async () => {
    setIsRunning(true)
    try {
      appToast.fromActionResult(await ${actionHelperName}({ requestedAt: new Date().toISOString() }))
    } finally {
      setIsRunning(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap justify-end gap-2">
        <Button isPending={isRunning} onPress={runAction} variant="secondary">
          Ejecutar action
        </Button>
        <Button
          onPress={() =>
            ${openModalHelperName}({
              description: 'Reemplaza este modal con el flujo real de ${singleQuoted(options.title)}.',
              heading: 'Detalle de ${singleQuoted(options.title)}',
            })
          }
        >
          Ver detalle
        </Button>
      </div>
      <${tableComponentName} />
    </div>
  )
}
`
}

export function planResource(workspace: GeneratorWorkspace, featureDirectoryName: string, options: ResourceOptions, page?: PageOptions) {
  ensureFeatureExists(workspace, featureDirectoryName)
  const workspaceFile = `src/features/${featureDirectoryName}/components/${options.name}-workspace.tsx`

  if (workspace.exists(workspaceFile)) {
    throw new GeneratorError(`El workspace ya existe: ${workspaceFile}`, 409)
  }

  planAction(workspace, featureDirectoryName, { access: options.access, name: options.actionName, permissions: [], roles: [] })
  planModal(workspace, featureDirectoryName, {
    backdrop: 'blur',
    name: options.modalName,
    placement: 'center',
    presentation: 'drawer',
    size: 'md',
    title: `Detalle de ${options.title}`,
  })
  planTable(workspace, featureDirectoryName, { columns: [], name: options.tableName, title: options.title })
  const workspaceComponentName = `${toPascalCase(featureDirectoryName)}${toPascalCase(options.name)}Workspace`
  workspace.write(workspaceFile, createWorkspaceTemplate({ ...options, featureDirectoryName, workspaceComponentName }))
  const content = {
    imports: [`import { ${workspaceComponentName} } from '../components/${options.name}-workspace'`],
    jsx: `<${workspaceComponentName} />`,
  }
  if (page) {
    planPage(workspace, featureDirectoryName, page, content)
  }
  return content
}
