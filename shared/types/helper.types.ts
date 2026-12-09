export type LogoutResult = {
  url?: string
  setCookieHeaders?: string | string[]
}

export type LoginCiudadaniaResult = {
  url?: string
  /** `exp` del access token, en segundos. */
  sessionExpiresAt?: number
  setCookieHeaders?: string | string[]
}
