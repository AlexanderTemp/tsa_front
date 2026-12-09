import { appRoles } from '@shared/core/roles'
import type { LoginCiudadaniaPayload, SessionUser } from '@shared/core/types/auth.types'
import { nbasePermissions } from '@shared/generated/nbase-permissions'
import { AUTH_SERVICE_UNAVAILABLE_MESSAGE } from '@shared/messages/common'
import type { LoginInput } from '@shared/schemas/auth/login.schema'
import type { ChangePasswordFormInput } from '@shared/schemas/settings/change-password-form.schema'
import { startTransition } from 'react'
import { appConfig } from '@/shared/config/app-config'
import { paths } from '@/shared/config/paths'
import { authActions, getAuthSnapshot } from '@/shared/stores/auth.store'
import { createServerAction } from './client-action'
import { createLogger } from './logger'
import { acceptSession, clearSession, notifySessionChange, restoreSession, withSessionLock } from './session'

const loginAction = createServerAction('auth.login')
const changeRoleAction = createServerAction('auth.changeRole')
const changePasswordAction = createServerAction('auth.recoverPassword')
const logoutAction = createServerAction('auth.logout')
const ciudadaniaRedirectAction = createServerAction('auth.ciudadaniaRedirect')
const loginCiudadaniaAction = createServerAction('auth.loginCiudadania')
const logger = createLogger('auth-client')

async function runSessionAction<Result>(task: (signal: AbortSignal) => Promise<Result>) {
  const signal = AbortSignal.timeout(30_000)
  try {
    return await withSessionLock(signal, () => task(signal))
  } catch {
    return { status: 'error' as const, code: 503, message: AUTH_SERVICE_UNAVAILABLE_MESSAGE }
  }
}

const skipAuthRole = { id: 'skip-auth-admin', code: appRoles.administrator, name: 'Administrador' }

const skipAuthUser: SessionUser = {
  id: 'skip-auth-user',
  email: 'sin-login@agetic.gob.bo',
  givenNames: 'Usuario',
  firstSurname: 'de desarrollo',
  secondSurname: null,
  documentType: null,
  documentNumber: null,
  birthDate: null,
  ciudadaniaLinked: false,
  hasPassword: true,
  isActive: true,
  hasPhoto: false,
  photoUpdatedAt: null,
  hasCover: false,
  coverUpdatedAt: null,
  createdAt: new Date(0).toISOString(),
  roles: [skipAuthRole],
  activeRole: skipAuthRole,
  permissions: [...nbasePermissions],
}

export async function initializeAuth() {
  authActions.initialize()

  if (appConfig.auth.skip) {
    authActions.setAuthenticated(skipAuthUser)
    return
  }

  await restoreSession()
}

export async function loginWithCredentials(input: LoginInput) {
  return runSessionAction(async () => {
    const result = await loginAction(input)

    if (result.status === 'error') {
      logger.warn('Login failed', {
        email: input.email,
        message: result.message,
      })
      return result
    }

    acceptSession(result.data, result.sessionExpiresAt)
    return result
  })
}

export async function logout() {
  if (appConfig.auth.skip) {
    authActions.setAuthenticated(skipAuthUser)
    return {
      status: 'success' as const,
      message: 'Autenticación omitida por configuración local.',
    }
  }

  return runSessionAction(async () => {
    const result = await logoutAction()
    // El cierre local necesita su propio plazo aunque la acción haya agotado el de espera del bloqueo.
    await clearSession(AbortSignal.timeout(30_000))

    if (result.status === 'success' && result.url) {
      window.location.assign(result.url)
      return { ...result, redirecting: true as const }
    }

    return result
  })
}

export async function changeRole(roleId: string) {
  if (appConfig.auth.skip) {
    authActions.setAuthenticated(skipAuthUser)
    return {
      status: 'success' as const,
      message: 'El cambio de rol no aplica con autenticación omitida.',
      data: skipAuthUser,
    }
  }

  return runSessionAction(async () => {
    const result = await changeRoleAction({ roleId })

    if (result.status === 'error') {
      logger.warn('Role change failed', {
        roleId,
        message: result.message,
      })
      return result
    }

    acceptSession(result.data, result.sessionExpiresAt)
    return result
  })
}

/** El backend revoca todas las sesiones al cambiar la contraseña: el BFF abre una nueva y el cliente la adopta. */
export async function changePassword(input: ChangePasswordFormInput) {
  return runSessionAction(async () => {
    const result = await changePasswordAction(input)

    if (result.status === 'success') acceptSession(result.data, result.sessionExpiresAt)

    return result
  })
}

export async function startCiudadaniaLogin() {
  return ciudadaniaRedirectAction()
}

// El código de autorización es de un solo uso: en desarrollo StrictMode ejecuta dos veces el efecto
// de la página de callback, y el segundo canje fallaría e invalidaría el resultado del primero.
const ciudadaniaLogins = new Map<string, ReturnType<typeof runCiudadaniaLogin>>()

export function completeCiudadaniaLogin(payload: LoginCiudadaniaPayload) {
  let login = ciudadaniaLogins.get(payload.code)
  if (!login) {
    login = runCiudadaniaLogin(payload)
    ciudadaniaLogins.set(payload.code, login)
  }
  return login
}

async function runCiudadaniaLogin(payload: LoginCiudadaniaPayload) {
  const result = await runSessionAction(async () => {
    const response = await loginCiudadaniaAction(payload)
    if (response.status === 'success') notifySessionChange()
    return response
  })

  if (result.status === 'error') {
    logger.warn('Ciudadania login failed', {
      message: result.message,
    })
    return result
  }

  if (result.url) {
    window.location.href = result.url
    return result
  }

  await initializeAuth()

  if (!getAuthSnapshot().isAuthenticated) {
    return {
      status: 'error' as const,
      message: 'No se pudo iniciar la sesión',
    }
  }

  startTransition(() => {
    window.history.replaceState({}, '', paths.auth.ciudadania)
  })

  return {
    status: 'success' as const,
    redirectPath: appConfig.auth.redirectPath,
  }
}
