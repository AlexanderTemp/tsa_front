import { defineProtectedActionContract } from '../core/action-contract'
import type { ActivityPage } from '../schemas/auth/activity.schema'
import { loadActivitySchema } from '../schemas/auth/activity.schema'
import type { ProfileCoverState, ProfilePhotoState } from '../schemas/auth/profile-image.schema'
import { profileImageSchema } from '../schemas/auth/profile-image.schema'

type Payload<Data> = { data: Data }

const accountActionContracts = {
  setPhoto: defineProtectedActionContract<Payload<ProfilePhotoState>>()({ name: 'account.setPhoto', inputSchema: profileImageSchema }),
  removePhoto: defineProtectedActionContract<Payload<ProfilePhotoState>>()({ name: 'account.removePhoto' }),
  setCover: defineProtectedActionContract<Payload<ProfileCoverState>>()({ name: 'account.setCover', inputSchema: profileImageSchema }),
  removeCover: defineProtectedActionContract<Payload<ProfileCoverState>>()({ name: 'account.removeCover' }),
  loadActivity: defineProtectedActionContract<Payload<ActivityPage>>()({ name: 'account.loadActivity', inputSchema: loadActivitySchema }),
} as const

export { accountActionContracts }
export default accountActionContracts
