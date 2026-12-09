import type { ActivityPage } from '@shared/schemas/auth/activity.schema'
import { mutate } from 'swr'
import { unstable_serialize } from 'swr/infinite'

export function getActivityKey(index: number, previous: ActivityPage | null) {
  return previous && previous.page >= previous.pageCount ? null : ['account.activity', index + 1]
}

/** Vuelve a leer la actividad, por ejemplo después de una acción de la misma pantalla que la registra. */
export function refreshActivity() {
  return mutate(unstable_serialize(getActivityKey))
}
