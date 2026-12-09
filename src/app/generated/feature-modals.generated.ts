// Archivo generado automáticamente por scripts/generate-codegen.ts
// NO EDITAR MANUALMENTE

import type { AnyFeatureModalDefinition, FeatureModalLoaderRegistry } from '../modal/feature-modal'
export const featureModalLoaders = {
  'admin.auditEvent': async () => (await import('../../features/admin/modals/audit-event.modal')).default as AnyFeatureModalDefinition,
  'admin.parameterForm': async () =>
    (await import('../../features/admin/modals/parameter-form.modal')).default as AnyFeatureModalDefinition,
  'admin.roleForm': async () => (await import('../../features/admin/modals/role-form.modal')).default as AnyFeatureModalDefinition,
  'admin.userForm': async () => (await import('../../features/admin/modals/user-form.modal')).default as AnyFeatureModalDefinition,
  'demo.healthCheck': async () => (await import('../../features/demo/modals/health-check.modal')).default as AnyFeatureModalDefinition,
  'settings.navigationTags': async () =>
    (await import('../../features/settings/modals/navigation-tags.modal')).default as AnyFeatureModalDefinition,
  'timestamp.planForm': async () => (await import('../../features/timestamp/modals/plan-form.modal')).default as AnyFeatureModalDefinition,
} as const satisfies FeatureModalLoaderRegistry
