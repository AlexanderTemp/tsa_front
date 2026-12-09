import { defineFeatureManifest } from '@/app/router/feature-manifest'
import { lazyRouteComponent } from '@/app/router/lazy-route'
import { paths } from '@/shared/config/paths'
import { appIcons } from '@/shared/ui/icon/catalog'

const AdminUsersPage = lazyRouteComponent(() => import('./pages/users-page'), 'AdminUsersPage', { fullScreen: false })
const AdminRolesPage = lazyRouteComponent(() => import('./pages/roles-page'), 'AdminRolesPage', { fullScreen: false })
const AdminPermissionsPage = lazyRouteComponent(() => import('./pages/permissions-page'), 'AdminPermissionsPage', { fullScreen: false })
const AdminAuditPage = lazyRouteComponent(() => import('./pages/audit-page'), 'AdminAuditPage', { fullScreen: false })
const AdminParametersPage = lazyRouteComponent(() => import('./pages/parameters-page'), 'AdminParametersPage', { fullScreen: false })

const adminFeatureManifest = defineFeatureManifest({
  feature: 'admin',
  defaults: {
    access: 'protected',
    shell: 'workspace',
  },
  routes: [
    {
      path: paths.admin.users,
      title: 'Usuarios',
      description: 'Cuentas de acceso, sus roles y su estado.',
      permissions: ['users:read'],
      navigation: {
        id: 'admin.users',
        description: 'Cuentas, roles asignados y estado',
        icon: appIcons.adminPage.users,
        section: 'Administración',
        order: 10,
        matchMode: 'exact',
      },
      panel: {
        description: 'Cuentas de acceso, roles asignados, estado y desbloqueo después de intentos fallidos.',
      },
      element: <AdminUsersPage />,
    },
    {
      path: paths.admin.roles,
      title: 'Roles',
      description: 'Roles y permisos que definen el acceso de cada cuenta.',
      permissions: ['roles:read'],
      navigation: {
        id: 'admin.roles',
        description: 'Roles y permisos',
        icon: appIcons.adminPage.roles,
        section: 'Administración',
        order: 20,
        matchMode: 'exact',
      },
      panel: {
        description: 'Roles disponibles y los permisos que otorgan. Los roles de sistema no se inactivan ni eliminan.',
      },
      element: <AdminRolesPage />,
    },
    {
      path: paths.admin.permissions,
      title: 'Permisos',
      description: 'Permisos que otorga cada rol.',
      permissions: ['roles:read'],
      navigation: {
        id: 'admin.permissions',
        description: 'Qué permite cada rol',
        icon: appIcons.adminPage.permissions,
        section: 'Administración',
        order: 25,
        matchMode: 'exact',
      },
      panel: {
        description: 'Permisos que otorga cada rol. El backend define el catálogo de permisos; ADMINISTRADOR los tiene siempre todos.',
      },
      element: <AdminPermissionsPage />,
    },
    {
      path: paths.admin.parameters,
      title: 'Paramétricas',
      description: 'Catálogos de valores que usan los formularios y procesos.',
      permissions: ['parameters:manage'],
      navigation: {
        id: 'admin.parameters',
        description: 'Catálogos de valores',
        icon: appIcons.adminPage.parameters,
        section: 'Administración',
        order: 30,
        matchMode: 'exact',
      },
      panel: {
        description: 'Catálogos de valores agrupados, como los tipos de documento. Se inactivan en lugar de eliminarse.',
      },
      element: <AdminParametersPage />,
    },
    {
      path: paths.admin.audit,
      title: 'Auditoría',
      description: 'Historial de inicios de sesión y cambios en cuentas, roles y paramétricas.',
      permissions: ['audit:read'],
      navigation: {
        id: 'admin.audit',
        description: 'Historial de acciones',
        icon: appIcons.adminPage.audit,
        section: 'Administración',
        order: 40,
        matchMode: 'exact',
      },
      panel: {
        description: 'Historial de inicios de sesión y cambios en cuentas, roles y paramétricas.',
      },
      element: <AdminAuditPage />,
    },
  ],
})

export default adminFeatureManifest
