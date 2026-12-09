import { createServerAction } from '@/shared/lib/client-action'

export const setProfileCoverAction = createServerAction('account.setCover', { timeoutMs: 40_000 })
export const removeProfileCoverAction = createServerAction('account.removeCover')
export const loadActivityAction = createServerAction('account.loadActivity', { retries: 1 })
