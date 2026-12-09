import type { LoadMySubscriptionsResult } from '@shared/schemas/timestamp/load-my-subscriptions.schema'

const labels = new Map<LoadMySubscriptionsResult[number]['status'], string>([
  ['PENDIENTE_FIRMA', 'Pendiente de firma'],
  ['ACTIVA', 'Activa'],
  ['SUSPENDIDA', 'Suspendida'],
  ['CANCELADA', 'Cancelada'],
])

export function subscriptionStatusLabel(status: LoadMySubscriptionsResult[number]['status']) {
  return labels.get(status) ?? status
}
