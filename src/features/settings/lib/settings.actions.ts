import { createServerAction } from '@/shared/lib/client-action'

export const setProfilePhotoAction = createServerAction('account.setPhoto', { timeoutMs: 40_000 })
export const removeProfilePhotoAction = createServerAction('account.removePhoto')
