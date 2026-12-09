import { generateCookie } from 'hono/cookie'
import type { CookieOptions } from 'hono/utils/cookie'

export const accessTokenCookieName = process.env.COOKIE_ACCESS_TOKEN || 'adas-3-token'

const SESSION_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24

const isProduction = process.env.NODE_ENV === 'production'

export const accessTokenCookieOptions = {
  // Sin COOKIE_DOMAIN la cookie es host-only: no viaja a otros subdominios.
  domain: (isProduction && process.env.COOKIE_DOMAIN) || undefined,
  httpOnly: true,
  path: '/',
  secure: isProduction,
  sameSite: 'Lax',
} as const satisfies CookieOptions

export function createAccessTokenCookie(token: string) {
  return generateCookie(accessTokenCookieName, token, {
    ...accessTokenCookieOptions,
    maxAge: SESSION_COOKIE_MAX_AGE_SECONDS,
  })
}

export function createClearAccessTokenCookie() {
  return generateCookie(accessTokenCookieName, '', {
    ...accessTokenCookieOptions,
    maxAge: 0,
  })
}
