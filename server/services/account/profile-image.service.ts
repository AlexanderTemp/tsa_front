import { z } from 'zod'
import type { ProfileCoverState, ProfilePhotoState } from '../../../shared/schemas/auth/profile-image.schema'
import { backendFetch } from '../../utils/backend-client'
import { nbaseResponse } from '../../utils/nbase-api'
import { errorFrom, type NbaseResult } from '../../utils/nbase-backend'
import { nbaseRequest } from '../../utils/nbase-client'

const photoStateSchema = nbaseResponse('UserResponseDto', z.object({ hasPhoto: z.boolean(), photoUpdatedAt: z.string().nullable() }))
const coverStateSchema = nbaseResponse('UserResponseDto', z.object({ hasCover: z.boolean(), coverUpdatedAt: z.string().nullable() }))

/** El backend recibe la imagen como `multipart/form-data` (campo `file`), por eso no usa `nbaseRequest`, que envía JSON. */
function imageUpload(token: string, file: File) {
  const body = new FormData()
  body.append('file', file)
  return { body, headers: { authorization: `Bearer ${token}` }, timeoutMs: 25_000 }
}

async function readImageState<State>(response: Response, schema: z.ZodType<State>): Promise<NbaseResult<State>> {
  const data: unknown = await response.json().catch(() => null)
  if (!response.ok) return errorFrom(response.status, data)

  const parsed = schema.safeParse(data)
  return parsed.success ? { ok: true, value: parsed.data } : { ok: false, status: 502, message: 'Respuesta inválida del backend' }
}

export async function uploadProfilePhoto(token: string, file: File): Promise<NbaseResult<ProfilePhotoState>> {
  const response = await backendFetch({ method: 'PUT', path: '/users/me/photo' }, imageUpload(token, file))
  return readImageState(response, photoStateSchema)
}

export async function uploadProfileCover(token: string, file: File): Promise<NbaseResult<ProfileCoverState>> {
  const response = await backendFetch({ method: 'PUT', path: '/users/me/cover' }, imageUpload(token, file))
  return readImageState(response, coverStateSchema)
}

export async function removeProfilePhoto(token: string): Promise<NbaseResult<ProfilePhotoState>> {
  const result = await nbaseRequest(token, { method: 'DELETE', path: '/users/me/photo' })
  return result.ok ? { ok: true, value: { hasPhoto: false, photoUpdatedAt: null } } : result
}

export async function removeProfileCover(token: string): Promise<NbaseResult<ProfileCoverState>> {
  const result = await nbaseRequest(token, { method: 'DELETE', path: '/users/me/cover' })
  return result.ok ? { ok: true, value: { hasCover: false, coverUpdatedAt: null } } : result
}
