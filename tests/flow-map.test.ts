import { describe, expect, test } from 'bun:test'
import path from 'node:path'
import { createElement } from 'react'
import { buildFlowGraph, modalTitle, readActionHelpers, submitActionReceivers } from '../scripts/_shared/flow-map'
import type { FeatureManifest } from '../src/app/router/feature-manifest'
import {
  flowCardWidth,
  flowColumnWidth,
  flowContractIssues,
  flowRowHeight,
  formConnectTargets,
  formDropStates,
  layoutFlowGraph,
  pathNodeIds,
  scopeFlowGraph,
  unusedNodeIds,
} from '../src/dev/flow-map/core/flow-graph'
import { collectFlowRoutes } from '../src/dev/flow-map/ui/flow-routes'
import { readMapReturn } from '../src/dev/map-return'

const projectRoot = path.join(import.meta.dir, '..')
const routes = [
  { component: 'AdminRolesPage', feature: 'admin', path: '/admin/roles', title: 'Roles' },
  { component: 'AdminPermissionsPage', feature: 'admin', path: '/admin/permissions', title: 'Permisos' },
  { component: 'NoExiste', feature: 'admin', path: '/admin/x', title: 'X' },
]

describe('mapa de flujo', () => {
  const graph = buildFlowGraph(projectRoot, routes)
  const has = (source: string, target: string) => graph.edges.some(edge => edge.source === source && edge.target === target)
  const rolesPage = 'file:src/features/admin/pages/roles-page.tsx'
  const roleModal = 'file:src/features/admin/modals/role-form.modal.tsx'
  const rolesTable = 'file:src/features/admin/components/roles-table.tsx'

  test('sigue el recorrido de una pantalla hasta los endpoints, pasando por su tabla', () => {
    expect(has(rolesPage, rolesTable)).toBe(true)
    expect(graph.nodes.find(node => node.id === rolesTable)).toMatchObject({ kind: 'table', label: 'Roles', sublabel: 'AdminRolesTable' })
    expect(has(rolesTable, roleModal)).toBe(true)
    expect(has(rolesPage, roleModal)).toBe(false)
    expect(has(roleModal, 'file:src/features/admin/components/role-form.tsx')).toBe(true)
    expect(has('file:src/features/admin/components/role-form.tsx', 'action:admin.saveRole')).toBe(true)
    expect(has(roleModal, 'action:admin.saveRole')).toBe(false)
    expect(has('action:admin.saveRole', 'endpoint:POST /roles')).toBe(true)
    expect(has(rolesTable, 'action:admin.loadRoles')).toBe(true)
    expect(has('action:admin.loadPermissionMatrix', 'endpoint:GET /roles/permissions')).toBe(true)
    expect(graph.unresolvedRoutes.map(route => route.component)).toEqual(['NoExiste'])
  })

  test('cada tabla, modal, formulario y action trae el código para usarlo', () => {
    const usageOf = (id: string) => graph.nodes.find(node => node.id === id)?.usage

    expect(usageOf(rolesTable)).toEqual({
      code: '<AdminRolesTable />',
      imports: "import { AdminRolesTable } from '@/features/admin/components/roles-table'",
    })
    expect(usageOf(roleModal)?.code).toBe('openRoleFormModal({ permissions })')
    expect(usageOf('file:src/features/admin/components/role-form.tsx')?.code).toContain('<AdminRoleForm submitAction=')
    expect(usageOf('action:admin.loadRoles')?.code).toBe('const table = useDataTable({ fetchAction: loadRolesTableAction })')
    expect(usageOf('action:admin.loadPermissions')?.code).toBe('const result = await loadPermissionsAction()')
    expect(usageOf(rolesPage)).toBeUndefined()
  })

  test('atribuye la action al formulario que la recibe en submitAction, si el archivo no la usa en otro lugar', () => {
    const receivers = submitActionReceivers(
      'role-form.modal.tsx',
      `import { deleteRoleAction, saveRoleAction } from '../lib/admin.actions'
const body = <RoleForm onCancel={close} submitAction={withSuccessToast(values => saveRoleAction(values))} />
const other = <RoleForm submitAction={values => deleteRoleAction(values)} />
const footer = <Button onPress={() => deleteRoleAction({ id })} />`
    )

    expect([...receivers]).toEqual([
      ['withSuccessToast', 'RoleForm'],
      ['values', 'RoleForm'],
      ['saveRoleAction', 'RoleForm'],
    ])
  })

  test('reconoce como carga de tabla la de un listado paginado de NBase', () => {
    expect(
      readActionHelpers(`export const listRolesAction = createServerAction('admin.listRoles')
export const listRolesTableAction = createNbaseListFetchAction('admin.listRoles')`)
    ).toEqual([
      { factory: 'Server', helper: 'listRolesAction', name: 'admin.listRoles' },
      { factory: 'TableFetch', helper: 'listRolesTableAction', name: 'admin.listRoles' },
    ])
  })

  test('el recorrido de un nodo incluye lo que lleva hasta él y lo que alcanza, no sus vecinos', () => {
    const path = pathNodeIds(graph, roleModal)

    expect([...path]).toEqual(expect.arrayContaining([rolesPage, roleModal, 'action:admin.saveRole', 'endpoint:PATCH /roles/{id}']))
    expect(path.has('action:admin.loadRoles')).toBe(false)
  })

  test('el alcance conserva lo que alcanzan las pantallas de la feature o la pantalla elegida', () => {
    const demo = scopeFlowGraph(graph, { feature: 'demo', page: null })
    const admin = scopeFlowGraph(graph, { feature: 'admin', page: null })
    const roles = scopeFlowGraph(graph, { feature: 'admin', page: rolesPage })

    expect(demo.nodes.some(node => node.kind === 'page')).toBe(false)
    expect(demo.nodes.every(node => node.feature === 'demo' || node.kind === 'endpoint')).toBe(true)
    expect(admin.nodes.some(node => node.id === 'file:src/features/auth/components/login-form.tsx')).toBe(false)
    expect(admin.nodes.some(node => node.id === roleModal)).toBe(true)
    expect(roles.nodes.some(node => node.id === roleModal)).toBe(true)
    expect(roles.nodes.some(node => node.id === 'action:admin.loadPermissionMatrix')).toBe(false)
    expect(scopeFlowGraph(graph, { feature: null, page: null })).toBe(graph)
  })

  test('reconoce los formularios de configuración: el del editor y el escrito a mano', () => {
    const settings = buildFlowGraph(projectRoot, [
      { component: 'SettingsSecurityPage', feature: 'settings', path: '/settings/security', title: 'Seguridad' },
    ])
    const changePasswordForm = 'file:src/features/settings/components/change-password-form.tsx'
    const tagsForm = 'file:src/features/settings/components/navigation-tags-form.tsx'

    expect(settings.edges).toContainEqual({
      source: 'file:src/features/settings/pages/settings-security-page.tsx',
      target: changePasswordForm,
    })
    expect(settings.nodes.find(node => node.id === changePasswordForm)?.form).toEqual({ feature: 'settings', name: 'change-password' })
    expect(settings.edges).toContainEqual({ source: 'file:src/features/settings/modals/navigation-tags.modal.tsx', target: tagsForm })
    expect(settings.nodes.find(node => node.id === tagsForm)?.usage?.code).toBe('<SettingsNavigationTagsForm path={path} />')
  })

  test('un modal se muestra con los textos de su título y su clave', () => {
    const title = (expression: string) =>
      modalTitle('x.modal.tsx', `const modal = defineFeatureModal({ key: 'x.y', title: ${expression} })`)

    expect(graph.nodes.find(node => node.id === roleModal)).toMatchObject({ label: 'Editar rol … / Nuevo rol', sublabel: 'admin.roleForm' })
    expect(title("'Detalle'")).toBe('Detalle')
    expect(title("props => props.heading || 'Estado del sistema'")).toBe('Estado del sistema')
    expect(graph.nodes.find(node => node.id === 'file:src/features/settings/modals/navigation-tags.modal.tsx')?.label).toBe(
      'Etiquetas de …'
    )
    expect(title('props => getLabel(props.action)')).toBeUndefined()
  })

  test('las actions de lib son nodos con su feature y su archivo aunque nada las importe', () => {
    expect(graph.nodes.find(node => node.id === 'action:admin.saveRole')).toMatchObject({
      feature: 'admin',
      file: 'src/features/admin/lib/admin.actions.ts',
      sublabel: 'saveRoleAction',
    })
  })

  test('lo que ninguna pantalla alcanza aparece en el alcance de su feature', () => {
    const orphanGraph = {
      edges: [
        { source: 'page', target: 'table' },
        { source: 'orphan', target: 'load' },
      ],
      nodes: [
        { feature: 'reports', id: 'page', kind: 'page' as const, label: 'Reportes' },
        { feature: 'reports', id: 'table', kind: 'table' as const, label: 'Tabla' },
        { feature: 'reports', id: 'orphan', kind: 'modal' as const, label: 'Nuevo modal' },
        { feature: 'reports', id: 'load', kind: 'action' as const, label: 'reports.load' },
        { feature: 'other', id: 'other', kind: 'form' as const, label: 'Otro' },
      ],
      unresolvedRoutes: [],
    }

    expect([...unusedNodeIds(orphanGraph)]).toEqual(['orphan', 'other'])
    expect(scopeFlowGraph(orphanGraph, { feature: 'reports', page: null }).nodes.map(node => node.id)).toEqual([
      'page',
      'table',
      'orphan',
      'load',
    ])
    expect(scopeFlowGraph(orphanGraph, { feature: 'reports', page: 'page' }).nodes.map(node => node.id)).toEqual(['page', 'table'])
  })

  test('los editores solo vuelven al mapa de flujo', () => {
    expect(readMapReturn('/__dev/flujo?feature=admin')).toBe('/__dev/flujo?feature=admin')
    expect(readMapReturn('/__dev/flujo')).toBe('/__dev/flujo')
    expect(readMapReturn('https://example.com')).toBeNull()
    expect(readMapReturn('/__dev/flujoextra')).toBeNull()
  })

  test('un formulario del editor se conecta a las actions de su feature y a endpoints con cuerpo sin parámetros', () => {
    const form = { form: { feature: 'admin', name: 'rol' }, id: 'file:form', kind: 'form' as const, label: 'Rol' }
    const project = {
      actions: [
        { feature: 'admin', helper: 'saveRoleAction', inputSchema: 'roleFormSchema', name: 'admin.saveRole' },
        { feature: 'demo', helper: 'x', inputSchema: 'xSchema', name: 'demo.x' },
      ],
      endpoints: [
        { dto: null, key: 'POST /roles', summary: '' },
        { dto: null, key: 'PATCH /roles/{id}', summary: '' },
      ],
    }
    const nodes = [
      form,
      { id: 'action:admin.saveRole', kind: 'action' as const, label: 'admin.saveRole' },
      { id: 'action:demo.x', kind: 'action' as const, label: 'demo.x' },
      { id: 'endpoint:POST /roles', kind: 'endpoint' as const, label: 'POST /roles' },
      { id: 'endpoint:PATCH /roles/{id}', kind: 'endpoint' as const, label: 'PATCH /roles/{id}' },
    ]

    expect([...formConnectTargets({ nodes }, form, project)]).toEqual(['action:admin.saveRole', 'endpoint:POST /roles'])
    expect(formConnectTargets({ nodes }, { ...form, form: undefined }, project).size).toBe(0)

    const compatibility = {
      actions: { 'admin.saveRole': { notes: ['La action descarta extra.'], status: 'warning' as const } },
      crud: [],
      endpoints: { 'POST /roles': { notes: ['Le faltan campos que el endpoint exige: code.'], status: 'incompatible' as const } },
    }
    const states = formDropStates({ nodes }, form, project, compatibility)
    expect(states.get('action:admin.saveRole')).toEqual({ note: 'La action descarta extra.', state: 'warning' })
    expect(states.get('endpoint:POST /roles')).toEqual({ note: 'Le faltan campos que el endpoint exige: code.', state: 'blocked' })
    expect(states.get('action:demo.x')).toEqual({ note: undefined, state: 'blocked' })
    expect(formDropStates({ nodes }, form, project, null).get('endpoint:POST /roles')?.state).toBe('target')
  })

  test('marca los endpoints con cambios incompatibles y los formularios y tablas que los usan o no coinciden con el contrato', () => {
    const issues = flowContractIssues(
      {
        edges: [
          { source: 'page', target: 'table' },
          { source: 'table', target: 'load' },
          { source: 'table', target: 'modal' },
          { source: 'modal', target: 'form' },
          { source: 'form', target: 'save' },
          { source: 'load', target: 'list' },
          { source: 'save', target: 'create' },
        ],
        nodes: [
          { id: 'page', kind: 'page', label: 'Pantalla' },
          { id: 'table', kind: 'table', label: 'Tabla' },
          { id: 'modal', kind: 'modal', label: 'Modal' },
          {
            contractTargets: [{ label: 'CRUD /roles', result: { notes: ['name: el contrato admite hasta 60.'], status: 'warning' } }],
            id: 'form',
            kind: 'form',
            label: 'Rol',
          },
          { id: 'load', kind: 'action', label: 'admin.loadRoles' },
          { id: 'save', kind: 'action', label: 'admin.saveRole' },
          { id: 'list', kind: 'endpoint', label: 'GET /roles', operation: 'GET /api/v1/roles' },
          { id: 'create', kind: 'endpoint', label: 'POST /roles', operation: 'POST /api/v1/roles' },
        ],
      },
      [
        {
          location: 'CreateRoleDto.name',
          message: 'La longitud máxima ahora es 60 (antes 150).',
          operations: ['POST /api/v1/roles'],
          severity: 'breaking',
        },
      ]
    )

    expect([...issues.keys()].sort()).toEqual(['create', 'form'])
    expect(issues.get('create')).toEqual({
      notes: ['CreateRoleDto.name: La longitud máxima ahora es 60 (antes 150).'],
      status: 'incompatible',
    })
    expect(issues.get('form')).toEqual({
      notes: [
        'CRUD /roles: name: el contrato admite hasta 60.',
        'POST /roles · CreateRoleDto.name: La longitud máxima ahora es 60 (antes 150).',
      ],
      status: 'warning',
    })
  })

  test('ubica cada tipo de nodo en su columna, sin columnas vacías', () => {
    const { positions } = layoutFlowGraph(graph)

    expect(positions.get(rolesPage)?.x).toBe(0)
    expect(positions.get(roleModal)?.x).toBeGreaterThan(0)
    expect(positions.get('endpoint:POST /roles')?.x).toBeGreaterThan(positions.get('action:admin.saveRole')?.x ?? 0)

    const { positions: withoutModals } = layoutFlowGraph({
      edges: [{ source: 'page', target: 'action' }],
      nodes: [
        { id: 'page', kind: 'page', label: 'Pantalla' },
        { id: 'action', kind: 'action', label: 'Action' },
      ],
    })
    expect(withoutModals.get('action')?.x).toBe(flowColumnWidth)
  })

  test('una conexión que salta columnas pasa por un hueco de la columna intermedia, no detrás de un nodo', () => {
    const { positions, waypoints } = layoutFlowGraph({
      edges: [
        { source: 'page', target: 'form' },
        { source: 'page', target: 'load' },
        { source: 'form', target: 'submit' },
      ],
      nodes: [
        { id: 'page', kind: 'page', label: 'Pantalla' },
        { id: 'form', kind: 'form', label: 'Formulario' },
        { id: 'load', kind: 'action', label: 'Carga' },
        { id: 'submit', kind: 'action', label: 'Envío' },
      ],
    })

    expect(positions.get('form')?.y).toBe(positions.get('page')?.y)
    expect(positions.get('load')?.y).not.toBe(positions.get('page')?.y)
    expect(waypoints.get('page→load')).toEqual([{ x1: flowColumnWidth, x2: flowColumnWidth + flowCardWidth, y: flowRowHeight + 31 }])
    expect(waypoints.has('page→form')).toBe(false)
  })

  test('lee las rutas de los manifests con el componente de cada una', () => {
    const LazyPage = () => null
    LazyPage.displayName = 'LazyRoute(ReportsPage)'
    const manifests = [
      {
        feature: 'reports',
        routes: [
          {
            children: [{ element: createElement(LazyPage), path: 'detalle', title: 'Detalle' }],
            element: createElement(LazyPage),
            path: '/reportes',
            title: 'Reportes',
          },
        ],
      },
      { feature: 'dev-tools', routes: [{ element: createElement(LazyPage), path: '/__dev', title: 'Dev' }] },
    ] as unknown as FeatureManifest[]

    expect(collectFlowRoutes(manifests, ['dev-tools'])).toEqual([
      { component: 'ReportsPage', feature: 'reports', path: '/reportes', title: 'Reportes' },
      { component: 'ReportsPage', feature: 'reports', path: '/reportes/detalle', title: 'Detalle' },
    ])
  })
})
