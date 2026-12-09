export type SessionRole = {
  id: string
  code: string
  name: string
}

export type SessionUser = {
  id: string
  email: string
  givenNames: string | null
  firstSurname: string | null
  secondSurname: string | null
  documentType: string | null
  documentNumber: string | null
  birthDate: string | null
  ciudadaniaLinked: boolean
  hasPassword: boolean
  isActive: boolean
  hasPhoto: boolean
  photoUpdatedAt: string | null
  hasCover: boolean
  coverUpdatedAt: string | null
  createdAt: string
  roles: SessionRole[]
  activeRole: SessionRole
  permissions: string[]
}

export type LoginCiudadaniaPayload = {
  code: string
  state: string
  // biome-ignore lint/style/useNamingConvention: backend payload uses snake_case.
  session_state?: string
  iss?: string
}

/** @public */
export type AuthStatus = 'unknown' | 'unavailable' | 'guest' | 'authenticated'

export type AuthSnapshot = {
  status: AuthStatus
  isInitialized: boolean
  isAuthenticated: boolean
  user: SessionUser | null
  role: string
  permissions: string[]
}
