import { defineProtectedActionContract } from '../core/action-contract'
import type { StoredPreferencesDocument } from '../schemas/core/preferences.schema'
import { savePreferencesSchema } from '../schemas/core/preferences.schema'

type PreferencesPayload = { data: StoredPreferencesDocument }

const preferencesActionContracts = {
  load: defineProtectedActionContract<PreferencesPayload>()({ name: 'preferences.load' }),
  save: defineProtectedActionContract<PreferencesPayload>()({ name: 'preferences.save', inputSchema: savePreferencesSchema }),
} as const

export { preferencesActionContracts }
export default preferencesActionContracts
