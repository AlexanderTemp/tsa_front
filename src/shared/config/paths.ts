export const paths = {
  root: '/',
  auth: {
    root: '/auth',
    login: '/auth/login',
    ciudadania: '/auth/ciudadania',
    ciudadaniaCallback: '/ciudadania-autorizar',
  },
  dashboard: {
    root: '/dashboard',
  },
  profile: {
    root: '/profile',
  },
  admin: {
    users: '/admin/users',
    roles: '/admin/roles',
    permissions: '/admin/permissions',
    parameters: '/admin/parameters',
    audit: '/admin/audit',
  },
  settings: {
    root: '/settings',
    account: '/settings/account',
    security: '/settings/security',
    appearance: '/settings/appearance',
    help: '/settings/help',
  },
  timestamp: {
    root: '/sellado-tiempo',
    plan: '/timestamp/plan',
    subscriptions: '/timestamp/subscriptions',
  },
} as const
