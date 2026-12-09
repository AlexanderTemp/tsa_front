import { storedPreferencesDocumentSchema } from '../../../shared/schemas/core/preferences.schema'
import { type NbaseSchema, nbaseResponse } from '../../utils/nbase-api'
import { nbaseRequest } from '../../utils/nbase-client'

const preferencesResponse = nbaseResponse('PreferencesResponseDto', storedPreferencesDocumentSchema)

export function fetchPreferences(token: string) {
  return nbaseRequest(token, { method: 'GET', path: '/users/me/preferences' }, preferencesResponse)
}

export function savePreferences(token: string, data: Record<string, unknown>) {
  return nbaseRequest(
    token,
    { method: 'PUT', path: '/users/me/preferences', body: { data } satisfies NbaseSchema<'UpdatePreferencesDto'> },
    preferencesResponse
  )
}
