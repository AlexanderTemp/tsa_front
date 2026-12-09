import type { SessionUser } from '../../shared/core/types/auth.types'

const adminRole = { id: '7b1f0c1e-0000-4000-8000-000000000001', code: 'ADMINISTRADOR', name: 'Administrador' }

export const testUser: SessionUser = {
  id: 'user-1',
  email: 'admin@example.com',
  givenNames: 'Ada',
  firstSurname: 'Lovelace',
  secondSurname: null,
  documentType: 'CI',
  documentNumber: '123456',
  birthDate: '1815-12-10',
  ciudadaniaLinked: false,
  hasPassword: true,
  isActive: true,
  hasPhoto: false,
  photoUpdatedAt: null,
  hasCover: false,
  coverUpdatedAt: null,
  createdAt: '2026-01-15T12:00:00.000Z',
  roles: [adminRole],
  activeRole: adminRole,
  permissions: ['users:read', 'users:manage'],
}

export function createTestJwt(expiresAt = Math.floor(Date.now() / 1000) + 3600) {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode({ exp: expiresAt })}.unsigned`
}

export function createSessionResponse({ activeRole, permissions, ...user }: SessionUser = testUser) {
  return new Response(JSON.stringify({ user, activeRole, permissions }), {
    status: 200,
    headers: {
      'content-type': 'application/json',
    },
  })
}
