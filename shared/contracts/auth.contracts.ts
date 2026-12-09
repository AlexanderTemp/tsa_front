import { defineProtectedActionContract, definePublicActionContract } from '../core/action-contract'
import type { SessionUser } from '../core/types/auth.types'
import { changeRoleSchema } from '../schemas/auth/change-role.schema'
import { loginSchema } from '../schemas/auth/login.schema'
import { loginCiudadaniaSchema } from '../schemas/auth/login-ciudadania.schema'
import { changePasswordFormSchema } from '../schemas/settings/change-password-form.schema'
import type { LoginCiudadaniaResult, LogoutResult } from '../types/helper.types'

type UserPayload = {
  data: SessionUser
  /** `exp` del access token, en segundos. */
  sessionExpiresAt?: number
}

const authActionContracts = {
  getProfile: defineProtectedActionContract<UserPayload>()({
    name: 'auth.getProfile',
  }),
  login: definePublicActionContract<UserPayload>()({
    name: 'auth.login',
    inputSchema: loginSchema,
  }),
  changeRole: defineProtectedActionContract<UserPayload>()({
    name: 'auth.changeRole',
    inputSchema: changeRoleSchema,
  }),
  recoverPassword: defineProtectedActionContract<UserPayload>()({
    name: 'auth.recoverPassword',
    inputSchema: changePasswordFormSchema,
  }),
  loginCiudadania: definePublicActionContract<LoginCiudadaniaResult>()({
    name: 'auth.loginCiudadania',
    inputSchema: loginCiudadaniaSchema,
  }),
  // Pública: con el access token vencido el logout todavía debe revocar el refresh token y borrar las cookies.
  logout: definePublicActionContract<LogoutResult>()({
    name: 'auth.logout',
  }),
  ciudadaniaRedirect: definePublicActionContract<{ url: string; setCookieHeaders?: string | string[] }>()({
    name: 'auth.ciudadaniaRedirect',
  }),
} as const

export { authActionContracts }
export default authActionContracts
