import { preferencesActionContracts as contracts } from '../../../shared/contracts/preferences.contracts'
import { fetchPreferences, savePreferences } from '../../services/preferences/preferences.service'
import { toActionResult } from '../../utils/nbase-client'
import { protectedAction } from '../../utils/server-action.utils'

const loadPreferences = protectedAction(contracts.load, async (_input, token) =>
  toActionResult(await fetchPreferences(token), 'Preferencias cargadas.')
)

const savePreferencesAction = protectedAction(contracts.save, async (input, token) =>
  toActionResult(await savePreferences(token, input.data), 'Preferencias guardadas.')
)

const preferencesServerActions = {
  [contracts.load.name]: loadPreferences,
  [contracts.save.name]: savePreferencesAction,
} as const

export default preferencesServerActions
