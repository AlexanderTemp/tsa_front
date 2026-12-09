import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { applyFormDeletion, listFormActions, planFormDeletion, planFormFiles } from '../scripts/_shared/form-builder-files'
import type { FormFilePlan } from '../src/dev/form-builder/core/file-plan'
import type { FormSpec } from '../src/dev/form-builder/core/form-spec'
import { getFormNames } from '../src/dev/form-builder/core/naming'
import { sampleSpec } from './fixtures/form-builder-sample'

const projectRoot = path.join(import.meta.dir, '..')
// `admin` es permanente: los archivos reales de acciones siguen existiendo tras `bun run demo:remove`.
const actionFiles = [
  'shared/contracts/admin.contracts.ts',
  'server/actions/admin/admin.actions.ts',
  'src/features/admin/lib/admin.actions.ts',
]
const spec: FormSpec = { ...sampleSpec, feature: 'admin' }
const withoutAction: FormSpec = { ...spec, action: { ...spec.action, enabled: false } }
const { componentName, paths } = getFormNames(spec)
// Cada operación formatea con Biome en un proceso aparte.
const timeout = 30_000

let root = ''

const read = (relativePath: string) => readFileSync(path.join(root, relativePath), 'utf8')
const hashes = (plan: FormFilePlan) => Object.fromEntries(plan.files.map(file => [file.path, file.beforeHash]))

function write(relativePath: string, content: string) {
  mkdirSync(path.dirname(path.join(root, relativePath)), { recursive: true })
  writeFileSync(path.join(root, relativePath), content)
}

function generate(spec: FormSpec) {
  for (const file of planFormFiles(root, spec).files) write(file.path, file.after)
}

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), 'form-builder-'))
  symlinkSync(path.join(projectRoot, 'node_modules'), path.join(root, 'node_modules'))
  for (const file of ['biome.json', '.gitignore']) cpSync(path.join(projectRoot, file), path.join(root, file))
  write('src/features/admin/manifest.tsx', 'export {}\n')
  for (const file of actionFiles) write(file, readFileSync(path.join(projectRoot, file), 'utf8'))
})

afterEach(() => {
  rmSync(root, { force: true, recursive: true })
})

describe('form builder files', () => {
  test(
    'eliminar un formulario devuelve los archivos de acciones a como estaban',
    () => {
      const originals = actionFiles.map(read)
      generate(spec)
      const plan = planFormDeletion(root, 'admin', 'solicitud-prueba')

      expect(plan.usages).toEqual([])
      expect(plan.files.filter(file => file.status === 'delete').map(file => file.path)).toEqual([
        paths.spec,
        paths.schema,
        paths.component,
      ])
      expect(actionFiles.map(file => plan.files.find(planned => planned.path === file)?.after)).toEqual(originals)
    },
    timeout
  )

  test(
    'no elimina un formulario que otro archivo usa',
    () => {
      generate(spec)
      write(
        'src/features/admin/pages/uso.tsx',
        `import { ${componentName} } from '../components/solicitud-prueba-form'\n\nexport const page = <${componentName} />\n`
      )
      const plan = planFormDeletion(root, 'admin', 'solicitud-prueba')

      expect(plan.usages).toEqual(['src/features/admin/pages/uso.tsx'])
      expect(() => applyFormDeletion(root, 'admin', 'solicitud-prueba', hashes(plan))).toThrow('se usa en')
      expect(existsSync(path.join(root, paths.component))).toBe(true)
    },
    timeout
  )

  test(
    'no elimina un schema que no generó el editor',
    () => {
      generate(withoutAction)
      write(paths.schema, 'export const escritoAMano = true\n')

      expect(() => planFormDeletion(root, 'admin', 'solicitud-prueba')).toThrow('no fue generado por el editor')
    },
    timeout
  )

  test(
    'cancela la eliminación si un archivo cambió después de revisarla',
    () => {
      generate(withoutAction)
      const plan = planFormDeletion(root, 'admin', 'solicitud-prueba')
      write(paths.component, `${read(paths.component)}\n// cambio posterior\n`)

      expect(() => applyFormDeletion(root, 'admin', 'solicitud-prueba', hashes(plan))).toThrow('cambió desde la revisión')
      expect(existsSync(path.join(root, paths.spec))).toBe(true)
    },
    timeout
  )

  test(
    'sin action elimina los archivos generados y la carpeta de specs vacía',
    () => {
      const originals = actionFiles.map(read)
      generate(withoutAction)
      const plan = planFormDeletion(root, 'admin', 'solicitud-prueba')
      const result = applyFormDeletion(root, 'admin', 'solicitud-prueba', hashes(plan))

      expect(result.changed).toEqual([paths.spec, paths.schema, paths.component])
      expect([paths.spec, paths.schema, paths.component].some(file => existsSync(path.join(root, file)))).toBe(false)
      expect(existsSync(path.join(root, 'src/features/admin/forms'))).toBe(false)
      expect(actionFiles.map(read)).toEqual(originals)
    },
    timeout
  )
})

describe('server action del formulario', () => {
  const planned = (formSpec: FormSpec) => {
    const plan = planFormFiles(root, formSpec)
    return { files: new Map(plan.files.map(file => [file.path, file.after])), notes: plan.notes }
  }
  const withSnapshot = () =>
    write('server/generated/nbase-openapi.json', readFileSync(path.join(projectRoot, 'server/generated/nbase-openapi.json'), 'utf8'))

  test('permite una clave local de action que usa otra feature', () => {
    write('src/features/dashboard/manifest.tsx', 'export {}\n')
    const dashboardSpec: FormSpec = {
      ...sampleSpec,
      action: { ...sampleSpec.action, enabled: true, name: 'load-users', source: 'example' },
      feature: 'dashboard',
      name: 'solicitud',
    }
    const plan = planFormFiles(root, dashboardSpec)

    expect(new Map(plan.files.map(file => [file.path, file.after])).get('shared/contracts/dashboard.contracts.ts')).toContain(
      "name: 'dashboard.loadUsers'"
    )
  })

  test('el selector reconoce una action con tipos genéricos anidados y schema de entrada', () => {
    write('src/features/dashboard/manifest.tsx', 'export {}\n')
    write(
      'shared/schemas/dashboard/deep-action.schema.ts',
      "import { z } from 'zod'\nexport const deepActionSchema = z.object({ id: z.string() })\n"
    )
    write(
      'shared/contracts/dashboard.contracts.ts',
      `import { defineProtectedActionContract } from '../core/action-contract'\nimport { deepActionSchema } from '../schemas/dashboard/deep-action.schema'\n\nconst dashboardActionContracts = {\n  loadDeepData: defineProtectedActionContract<{ data: Array<{ id: string }> }>()({\n    name: 'dashboard.loadDeepData',\n    inputSchema: deepActionSchema,\n    permissions: ['users:read'],\n  }),\n}\n`
    )
    write(
      'src/features/dashboard/lib/dashboard.actions.ts',
      "export const loadDeepDataAction = createServerAction('dashboard.loadDeepData')\n"
    )

    expect(listFormActions(root)).toContainEqual({
      feature: 'dashboard',
      helper: 'loadDeepDataAction',
      inputSchema: 'deepActionSchema',
      name: 'dashboard.loadDeepData',
    })
  })

  test('solo ofrece actions JSON con schema de entrada y rechaza conectar una descarga de archivo al formulario', () => {
    write('shared/schemas/admin/report-id.schema.ts', "import { z } from 'zod'\nexport const reportIdSchema = z.object({ id: z.uuid() })\n")
    write(
      'shared/contracts/admin-report.contracts.ts',
      `import { defineProtectedActionContract } from '../core/action-contract'
import type { ActionFile } from '../core/types/action.types'
import { reportIdSchema } from '../schemas/admin/report-id.schema'

const dynamicResponseType = 'json' as const
const adminReportContracts = {
  downloadReport: defineProtectedActionContract<ActionFile>()({
    name: 'admin.downloadReport',
    inputSchema: reportIdSchema,
    permissions: ['users:read'],
    responseType: 'file',
  }),
  printReport: defineProtectedActionContract<{ data: { id: string } }>()({
    name: 'admin.printReport',
    inputSchema: reportIdSchema,
    permissions: ['users:read'],
    responseType: 'json',
  }),
  dynamicReport: defineProtectedActionContract<{ data: { id: string } }>()({
    name: 'admin.dynamicReport',
    inputSchema: reportIdSchema,
    permissions: ['users:read'],
    responseType: dynamicResponseType,
  }),
}

export default adminReportContracts
`
    )
    write(
      'src/features/admin/lib/admin.actions.ts',
      `${read('src/features/admin/lib/admin.actions.ts')}
export const downloadReportAction = createServerAction('admin.downloadReport')
export const printReportAction = createServerAction('admin.printReport')
export const dynamicReportAction = createServerAction('admin.dynamicReport')
`
    )

    const actions = listFormActions(root)
    expect(actions).toContainEqual({
      feature: 'admin',
      helper: 'printReportAction',
      inputSchema: 'reportIdSchema',
      name: 'admin.printReport',
    })
    expect(actions.map(action => action.name)).not.toContain('admin.downloadReport')
    expect(actions.map(action => action.name)).not.toContain('admin.dynamicReport')

    const fileActionSpec = {
      ...spec,
      action: { ...spec.action, existing: 'admin.downloadReport', source: 'existing' as const },
    }
    expect(() => planFormFiles(root, fileActionSpec)).toThrow('debe recibir datos, responder JSON')
    expect(existsSync(path.join(root, paths.schema))).toBe(false)
    expect(existsSync(path.join(root, paths.component))).toBe(false)

    const jsonActionSpec = {
      ...spec,
      action: { ...spec.action, existing: 'admin.printReport', source: 'existing' as const },
    }
    const jsonPlan = planFormFiles(root, jsonActionSpec)
    const jsonFiles = new Map(jsonPlan.files.map(file => [file.path, file.after]))
    expect(jsonFiles.get(paths.component)).toContain('printReportAction(toSolicitudPruebaFormPayload(values))')
  })

  test(
    'desde un endpoint genera una action que valida con el formulario y envía al backend solo los campos del contrato',
    () => {
      withSnapshot()
      const { files, notes } = planned({
        ...spec,
        action: { ...spec.action, endpoint: 'POST /parameters', name: 'create-parameter', source: 'endpoint' },
      })

      expect(files.get('shared/schemas/admin/create-parameter.schema.ts')).toContain('export const createParameterResultSchema')
      expect(files.get('shared/contracts/admin.contracts.ts')).toContain('inputSchema: solicitudPruebaFormSchema,')
      expect(files.get('server/actions/admin/admin.actions.ts')).toContain(
        "toNbaseBody(toSolicitudPruebaFormPayload(input), { fields: ['group', 'code', 'name', 'description', 'sortOrder'] })"
      )
      expect(files.get(paths.component)).toContain('createParameterAction(values)')
      expect(notes).toEqual([])
    },
    timeout
  )

  test(
    'una action existente recibe los valores si valida con el formulario, y si no, el registro convertido',
    () => {
      generate(spec)
      const ownAction = planned({ ...spec, action: { ...spec.action, existing: 'admin.submitSolicitudPrueba', source: 'existing' } })
      expect(ownAction.files.get(paths.component)).toContain('submitSolicitudPruebaAction(values)')
      expect([...ownAction.files.keys()]).not.toContain('shared/contracts/admin.contracts.ts')

      const otherAction = planned({ ...spec, action: { ...spec.action, existing: 'admin.saveRole', source: 'existing' } })
      expect(otherAction.files.get(paths.component)).toContain('saveRoleAction(toSolicitudPruebaFormPayload(values))')
      expect(otherAction.notes).toEqual([
        expect.stringContaining('admin.saveRole valida con saveRoleSchema'),
        expect.stringContaining('deja de usar admin.submitSolicitudPrueba'),
      ])
      expect(ownAction.notes.some(note => note.includes('deja de usar'))).toBe(false)
    },
    timeout
  )

  test('no ofrece la carga de una tabla, aunque tenga un helper de createServerAction', () => {
    const clientActions = 'src/features/admin/lib/admin.actions.ts'
    write(clientActions, `${read(clientActions)}export const loadRolesAction = createServerAction('admin.loadRoles')\n`)
    const names = listFormActions(root).map(action => action.name)

    expect(names).toContain('admin.saveRole')
    expect(names).not.toContain('admin.loadRoles')
  })

  test('rechaza un endpoint que necesita parámetros en la ruta', () => {
    withSnapshot()
    expect(() =>
      planFormFiles(root, { ...spec, action: { ...spec.action, endpoint: 'PATCH /roles/{id}', name: 'update-role', source: 'endpoint' } })
    ).toThrow('PATCH /roles/{id} necesita id')
  })
})
