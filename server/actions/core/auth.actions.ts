import { authActionContracts } from '../../../shared/contracts/auth.contracts'
import {
  GENERIC_ERROR_MESSAGE,
  LOGIN_SUCCESS_MESSAGE,
  LOGOUT_SUCCESS_MESSAGE,
  PASSWORD_UPDATED_SESSION_CLOSED_MESSAGE,
  PASSWORD_UPDATED_SUCCESS_MESSAGE,
  PROFILE_SUCCESS_MESSAGE,
  ROLE_CHANGED_SUCCESS_MESSAGE,
} from '../../../shared/messages/common'
import { getToken } from '../../utils/auth.utils'
import { invalidateSessionCache } from '../../utils/auth-session'
import { getTokenExpiration } from '../../utils/jwt'
import {
  createClearSessionCookies,
  type NbaseResult,
  type NbaseSessionResult,
  nbaseChangePassword,
  nbaseCompleteCiudadania,
  nbaseLogin,
  nbaseLogout,
  nbaseReopenSession,
  nbaseStartCiudadania,
  nbaseSwitchRole,
} from '../../utils/nbase-backend'
import { protectedAction, publicAction } from '../../utils/server-action.utils'

type ServerActionResult = Record<string, (...args: never[]) => Promise<unknown>>

function createApiError(message: string | undefined, code: number) {
  return {
    status: 'error' as const,
    code,
    message: message || GENERIC_ERROR_MESSAGE,
  }
}

function fromNbaseSession(result: NbaseResult<NbaseSessionResult>, message: string) {
  if (!result.ok) {
    return createApiError(result.message, result.status)
  }

  return {
    status: 'success' as const,
    message,
    data: result.value.user,
    sessionExpiresAt: getTokenExpiration(result.value.accessToken),
    setCookieHeaders: result.value.setCookieHeaders,
  }
}

const getProfile = protectedAction(authActionContracts.getProfile, async (_input, _token, _request, user) => {
  return {
    status: 'success',
    message: PROFILE_SUCCESS_MESSAGE,
    data: user,
  }
})

export const login = publicAction(authActionContracts.login, async input =>
  fromNbaseSession(await nbaseLogin(input.email, input.password), LOGIN_SUCCESS_MESSAGE)
)

const changeRole = protectedAction(authActionContracts.changeRole, async (input, token, request) => {
  invalidateSessionCache(token)
  return fromNbaseSession(await nbaseSwitchRole(request, input.roleId), ROLE_CHANGED_SUCCESS_MESSAGE)
})

export const recoverPassword = protectedAction(authActionContracts.recoverPassword, async (input, token, _request, user) => {
  const changed = await nbaseChangePassword(token, input.oldPassword, input.newPassword)
  if (!changed.ok) {
    return createApiError(changed.message, changed.status)
  }

  invalidateSessionCache(token)
  const session = await nbaseReopenSession(user.email, input.newPassword, user.activeRole.id)
  if (!session.ok) {
    return { ...createApiError(PASSWORD_UPDATED_SESSION_CLOSED_MESSAGE, 401), setCookieHeaders: createClearSessionCookies() }
  }

  return fromNbaseSession(session, PASSWORD_UPDATED_SUCCESS_MESSAGE)
})

const loginCiudadania = publicAction(authActionContracts.loginCiudadania, async (payload, request) => {
  const result = await nbaseCompleteCiudadania(request, {
    code: payload.code,
    state: payload.state,
    iss: payload.iss,
    // biome-ignore lint/style/useNamingConvention: backend query string uses snake_case.
    session_state: payload.session_state,
  })

  if (!result.ok) {
    return createApiError(result.message, result.status)
  }

  return {
    status: 'success' as const,
    message: LOGIN_SUCCESS_MESSAGE,
    sessionExpiresAt: getTokenExpiration(result.value.accessToken),
    setCookieHeaders: result.value.setCookieHeaders,
  }
})

const logout = publicAction(authActionContracts.logout, async (_input, request) => {
  const token = getToken(request)
  if (token) {
    invalidateSessionCache(token)
  }

  const { url, setCookieHeaders } = await nbaseLogout(request)
  return { status: 'success' as const, message: LOGOUT_SUCCESS_MESSAGE, url, setCookieHeaders }
})

const ciudadaniaRedirect = publicAction(authActionContracts.ciudadaniaRedirect, async () => {
  const result = await nbaseStartCiudadania()
  return result.ok
    ? { status: 'success' as const, message: LOGIN_SUCCESS_MESSAGE, ...result.value }
    : createApiError(result.message, result.status)
})

const authServerActions = {
  [authActionContracts.changeRole.name]: changeRole,
  [authActionContracts.recoverPassword.name]: recoverPassword,
  [authActionContracts.getProfile.name]: getProfile,
  [authActionContracts.login.name]: login,
  [authActionContracts.loginCiudadania.name]: loginCiudadania,
  [authActionContracts.logout.name]: logout,
  [authActionContracts.ciudadaniaRedirect.name]: ciudadaniaRedirect,
} as const satisfies ServerActionResult

export default authServerActions
