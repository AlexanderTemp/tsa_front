import { accountActionContracts as contracts } from '../../../shared/contracts/account.contracts'
import { fetchOwnActivity } from '../../services/account/activity.service'
import {
  removeProfileCover,
  removeProfilePhoto,
  uploadProfileCover,
  uploadProfilePhoto,
} from '../../services/account/profile-image.service'
import { invalidateSessionCache } from '../../utils/auth-session'
import { toActionResult } from '../../utils/nbase-client'
import { protectedAction } from '../../utils/server-action.utils'

// La sesión en caché trae `hasPhoto` y `hasCover`: se descarta para que la próxima verificación los lea del backend.
const setPhoto = protectedAction(contracts.setPhoto, async (input, token) => {
  const result = await uploadProfilePhoto(token, input.file)
  if (result.ok) invalidateSessionCache(token)
  return toActionResult(result, 'Foto de perfil actualizada.')
})

const removePhoto = protectedAction(contracts.removePhoto, async (_input, token) => {
  const result = await removeProfilePhoto(token)
  if (result.ok) invalidateSessionCache(token)
  return toActionResult(result, 'Foto de perfil eliminada.')
})

const setCover = protectedAction(contracts.setCover, async (input, token) => {
  const result = await uploadProfileCover(token, input.file)
  if (result.ok) invalidateSessionCache(token)
  return toActionResult(result, 'Portada actualizada.')
})

const removeCover = protectedAction(contracts.removeCover, async (_input, token) => {
  const result = await removeProfileCover(token)
  if (result.ok) invalidateSessionCache(token)
  return toActionResult(result, 'Portada eliminada.')
})

const loadActivity = protectedAction(contracts.loadActivity, async (input, token) =>
  toActionResult(await fetchOwnActivity(token, input), 'Actividad cargada.')
)

const accountServerActions = {
  [contracts.setPhoto.name]: setPhoto,
  [contracts.removePhoto.name]: removePhoto,
  [contracts.setCover.name]: setCover,
  [contracts.removeCover.name]: removeCover,
  [contracts.loadActivity.name]: loadActivity,
} as const

export default accountServerActions
