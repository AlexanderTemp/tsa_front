import { z } from 'zod'

const callbackParam = z.string().min(1).max(2048)

export const loginCiudadaniaSchema = z.object({
  code: callbackParam,
  state: callbackParam,
  // biome-ignore lint/style/useNamingConvention: parámetro del callback OIDC.
  session_state: callbackParam.optional(),
  iss: callbackParam.optional(),
})
