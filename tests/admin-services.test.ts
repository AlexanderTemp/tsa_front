import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { CalendarDate, getLocalTimeZone, today } from '@internationalized/date'
import { fetchAuditEvents } from '../server/services/admin/audit.service'
import { saveParameter } from '../server/services/admin/parameters.service'
import { fetchPermissionMatrix, fetchRoles, saveRole, setRolePermissions } from '../server/services/admin/roles.service'
import { fetchUserOptions, fetchUsers, saveUser } from '../server/services/admin/users.service'
import { roleFormSchema } from '../shared/schemas/admin/role-form.schema'
import { userFormSchema } from '../shared/schemas/admin/user-form.schema'
import type { SaveUserInput } from '../shared/schemas/admin/users.schema'

const originalFetch = globalThis.fetch

type Call = { method: string; path: string; query: URLSearchParams; body: unknown; authorization: string | null }
type FakeResponse = { status?: number; body?: unknown }

function mockBackend(handler: (call: Call) => FakeResponse) {
  const calls: Call[] = []
  globalThis.fetch = mock((input: string | URL, init?: RequestInit) => {
    const url = new URL(input.toString())
    const call: Call = {
      method: init?.method ?? 'GET',
      path: url.pathname.replace(/^\/api\/v1/, ''),
      query: url.searchParams,
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
      authorization: new Headers(init?.headers).get('authorization'),
    }
    calls.push(call)
    const { status = 200, body } = handler(call)
    return Promise.resolve({
      ok: status >= 200 && status < 300,
      status,
      headers: new Headers(),
      text: () => Promise.resolve(body === undefined ? '' : JSON.stringify(body)),
    })
  }) as unknown as typeof fetch
  return calls
}

const user = {
  id: '6f1c3c2e-5b1a-4c6e-9d1a-1b2c3d4e5f60',
  email: 'ana@example.com',
  givenNames: 'Ana',
  firstSurname: 'Quispe',
  secondSurname: null,
  documentType: 'CI',
  documentNumber: '1234567',
  birthDate: '1990-02-01',
  phone: null,
  gender: null,
  ciudadaniaLinked: false,
  hasPassword: true,
  isActive: true,
  lockedUntil: null,
  roles: [{ id: '0a6e1f3e-9c1d-4b7a-8f2e-3c4d5e6f7a80', code: 'USUARIO', name: 'Usuario' }],
  createdAt: '2026-01-01T00:00:00.000Z',
}

const userInput: SaveUserInput = {
  email: 'ana@example.com',
  password: '',
  roleIds: [user.roles[0].id],
  givenNames: 'Ana',
  firstSurname: 'Quispe',
  secondSurname: '',
  documentType: null,
  documentNumber: '',
  birthDate: new CalendarDate(1990, 2, 1),
  phone: '',
  gender: 'FEMENINO',
}

function role(code: string, name: string, userCount = 0) {
  return {
    id: crypto.randomUUID(),
    code,
    name,
    description: null,
    isSystem: false,
    isActive: true,
    permissions: [],
    userCount,
    createdAt: '2026-01-01T00:00:00.000Z',
  }
}

beforeEach(() => {
  process.env.BACKEND_BASE_URL = 'http://backend.test/api/v1'
})

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('administración con el backend NBase', () => {
  test('lista usuarios con la paginación, la búsqueda y los filtros del backend', async () => {
    const calls = mockBackend(() => ({ body: { items: [user], meta: { page: 2, limit: 100, total: 101, pageCount: 2 } } }))

    const result = await fetchUsers('token', {
      page: 2,
      rowsPerPage: 100,
      filterValue: '  ana ',
      fetchData: { isActive: false, role: 'TECNICO' },
    })

    expect(result).toEqual({ ok: true, value: { items: [user], total: 101 } })
    expect(calls[0].path).toBe('/users')
    expect(calls[0].authorization).toBe('Bearer token')
    expect(Object.fromEntries(calls[0].query)).toEqual({ page: '2', limit: '100', search: 'ana', role: 'TECNICO', isActive: 'false' })
  })

  test('carga las opciones de usuario solo desde roles activos', async () => {
    const activeRole = role('USUARIO', 'Usuario')
    const inactiveRole = { ...role('INACTIVO', 'Inactivo'), isActive: false }
    const calls = mockBackend(() => ({ body: [activeRole, inactiveRole] }))

    const result = await fetchUserOptions('token')

    expect(result).toEqual({
      ok: true,
      value: { roles: [{ code: activeRole.code, id: activeRole.id, name: activeRole.name }] },
    })
    expect(calls.map(call => `${call.method} ${call.path}`)).toEqual(['GET /roles'])
    expect(calls[0].authorization).toBe('Bearer token')
  })

  test('devuelve opciones de rol vacías si el backend deniega la lista de roles', async () => {
    const calls = mockBackend(() => ({ status: 403, body: { statusCode: 403, message: 'Sin permiso' } }))

    expect(await fetchUserOptions('token')).toEqual({ ok: true, value: { roles: [] } })
    expect(calls.map(call => `${call.method} ${call.path}`)).toEqual(['GET /roles'])
  })

  test('propaga el error del backend cuando se exceden 100 resultados por página', async () => {
    const calls = mockBackend(() => ({ status: 400, body: { statusCode: 400, message: 'limit no debe ser mayor que 100' } }))

    const result = await fetchUsers('token', { page: 1, rowsPerPage: 500, filterValue: '' })

    expect(calls[0].query.get('limit')).toBe('500')
    expect(result).toEqual({ ok: false, status: 400, message: 'limit no debe ser mayor que 100' })
  })

  test('envía el orden de la tabla con el campo del backend y omite columnas sin orden en el backend', async () => {
    const calls = mockBackend(() => ({ body: { items: [], meta: { page: 1, limit: 10, total: 0, pageCount: 1 } } }))
    const descriptor = { page: 1, rowsPerPage: 10, filterValue: '' }

    await fetchUsers('token', { ...descriptor, sortDescriptor: { column: 'name', direction: 'descending' } })
    await fetchUsers('token', { ...descriptor, sortDescriptor: { column: 'status', direction: 'ascending' } })
    await fetchUsers('token', { ...descriptor, sortDescriptor: { column: 'roles', direction: 'ascending' } })

    expect(calls.map(call => call.query.get('sort'))).toEqual(['-givenNames', 'isActive', null])
  })

  test('el historial filtra por acción y fecha, pagina por cursor y devuelve el cursor siguiente', async () => {
    const from = '2026-09-01T00:00:00.000Z'
    const calls = mockBackend(call => ({
      body: { items: [], meta: { total: 2 }, nextCursor: call.query.has('cursor') ? null : 'page-2-cursor' },
    }))
    const descriptor = {
      page: 1,
      rowsPerPage: 10,
      filterValue: 'ignorado',
      sortDescriptor: { column: 'occurredAt', direction: 'ascending' as const },
      fetchData: { action: 'user.', from },
    }

    const firstResult = await fetchAuditEvents('token', descriptor)
    expect(firstResult).toEqual({ ok: true, value: { items: [], total: 2, nextCursor: 'page-2-cursor' } })

    const secondResult = await fetchAuditEvents('token', { ...descriptor, cursor: 'page-2-cursor' })
    expect(secondResult).toEqual({ ok: true, value: { items: [], total: 2, nextCursor: null } })
    expect(calls.map(call => call.path)).toEqual(['/audit-events', '/audit-events'])
    expect(calls.map(call => Object.fromEntries(call.query))).toEqual([
      { page: '1', limit: '10', pagination: 'cursor', action: 'user.', from },
      { page: '1', limit: '10', pagination: 'cursor', cursor: 'page-2-cursor', action: 'user.', from },
    ])
  })

  test('crea un usuario sin contraseña ni documento incompleto y con la fecha en formato ISO', async () => {
    const calls = mockBackend(() => ({ status: 201, body: user }))

    await saveUser('token', userInput)

    expect(calls[0].method).toBe('POST')
    expect(calls[0].body).toEqual({
      email: 'ana@example.com',
      roleIds: userInput.roleIds,
      givenNames: 'Ana',
      firstSurname: 'Quispe',
      secondSurname: null,
      birthDate: '1990-02-01',
      phone: null,
      gender: 'FEMENINO',
    })
  })

  test('al editar una cuenta vinculada a Ciudadanía omite los datos sincronizados y envía documento, género y roles cambiados en el PATCH', async () => {
    const linkedUser = { ...user, ciudadaniaLinked: true }
    const otherRoleId = '1b7f2a4d-0d2e-4c8b-9a3f-4d5e6f7a8b91'
    const calls = mockBackend(() => ({ body: linkedUser }))

    await saveUser('token', { ...userInput, id: user.id, documentType: 'CI', documentNumber: '7654321' })
    expect(calls.map(call => call.method)).toEqual(['GET', 'PATCH'])
    expect(calls[1].body).toEqual({ email: 'ana@example.com', documentType: 'CI', documentNumber: '7654321', gender: 'FEMENINO' })

    calls.length = 0
    await saveUser('token', { ...userInput, id: user.id, roleIds: [otherRoleId, user.roles[0].id] })
    expect(calls.map(call => `${call.method} ${call.path}`)).toEqual([`GET /users/${user.id}`, `PATCH /users/${user.id}`])
    expect(calls[1].body).toEqual({ email: 'ana@example.com', gender: 'FEMENINO', roleIds: [otherRoleId, user.roles[0].id] })
  })

  test('al reordenar los mismos roles de una cuenta vinculada a Ciudadanía envía el nuevo orden en el PATCH', async () => {
    const secondRole = { id: '1b7f2a4d-0d2e-4c8b-9a3f-4d5e6f7a8b91', code: 'TECNICO', name: 'Técnico' }
    const linkedUser = { ...user, ciudadaniaLinked: true, roles: [user.roles[0], secondRole] }
    const calls = mockBackend(() => ({ body: linkedUser }))

    await saveUser('token', {
      ...userInput,
      id: user.id,
      roleIds: [secondRole.id, user.roles[0].id],
    })

    expect(calls.map(call => `${call.method} ${call.path}`)).toEqual([`GET /users/${user.id}`, `PATCH /users/${user.id}`])
    expect(calls[1].body).toEqual({ email: 'ana@example.com', gender: 'FEMENINO', roleIds: [secondRole.id, user.roles[0].id] })
  })

  test('si el PATCH que incluye roles falla, no intenta una segunda mutación', async () => {
    const calls = mockBackend(call =>
      call.method === 'PATCH' ? { status: 409, body: { statusCode: 409, message: 'No se pudieron actualizar los roles' } } : { body: user }
    )

    const result = await saveUser('token', { ...userInput, id: user.id, roleIds: ['1b7f2a4d-0d2e-4c8b-9a3f-4d5e6f7a8b91'] })

    expect(result).toEqual({ ok: false, status: 409, message: 'No se pudieron actualizar los roles' })
    expect(calls.map(call => `${call.method} ${call.path}`)).toEqual([`GET /users/${user.id}`, `PATCH /users/${user.id}`])
    expect(calls[1].body).toMatchObject({ roleIds: ['1b7f2a4d-0d2e-4c8b-9a3f-4d5e6f7a8b91'] })
  })

  test('devuelve el mensaje del backend y une los errores de validación', async () => {
    mockBackend(() => ({ status: 409, body: { statusCode: 409, message: 'Debe existir al menos un administrador activo' } }))
    expect(await saveUser('token', userInput)).toEqual({
      ok: false,
      status: 409,
      message: 'Debe existir al menos un administrador activo',
    })

    mockBackend(() => ({ status: 400, body: { statusCode: 400, message: ['name debe ser texto', 'code no es válido'] } }))
    expect(await saveRole('token', { code: 'X1', name: '', description: '', permissions: [] })).toEqual({
      ok: false,
      status: 400,
      message: 'name debe ser texto. code no es válido',
    })
  })

  test('no envía el código ni los permisos de ADMINISTRADOR al editar un rol', async () => {
    const calls = mockBackend(() => ({ body: role('ADMINISTRADOR', 'Administrador') }))

    await saveRole('token', {
      id: user.roles[0].id,
      code: 'ADMINISTRADOR',
      name: 'Administrador',
      description: '',
      permissions: ['users:read'],
    })

    expect(calls[0]).toMatchObject({ method: 'PATCH', body: { name: 'Administrador', description: null } })
  })

  test('al cambiar solo los permisos de un rol no envía su nombre ni su descripción', async () => {
    const calls = mockBackend(() => ({ body: role('TECNICO', 'Técnico') }))

    await setRolePermissions('token', user.roles[0].id, ['users:read', 'audit:read'])

    expect(calls[0]).toMatchObject({ method: 'PATCH', path: `/roles/${user.roles[0].id}` })
    expect(calls[0].body).toEqual({ permissions: ['users:read', 'audit:read'] })
  })

  test('la matriz de permisos reúne los roles y el catálogo, y falla si falta cualquiera', async () => {
    const permission = { code: 'users:read', description: 'Consultar usuarios' }
    mockBackend(call => ({ body: call.path === '/roles/permissions' ? [permission] : [role('TECNICO', 'Técnico')] }))
    const result = await fetchPermissionMatrix('token')
    expect(result.ok && result.value.permissions).toEqual([permission])
    expect(result.ok && result.value.roles.map(item => item.code)).toEqual(['TECNICO'])

    mockBackend(call =>
      call.path === '/roles/permissions' ? { status: 403, body: { statusCode: 403, message: 'Sin permiso' } } : { body: [] }
    )
    expect(await fetchPermissionMatrix('token')).toEqual({ ok: false, status: 403, message: 'Sin permiso' })
  })

  test('busca, ordena y pagina los roles en el servidor porque el backend los devuelve todos', async () => {
    mockBackend(() => ({ body: [role('USUARIO', 'Usuario', 5), role('TECNICO', 'Técnico', 1), role('SUPERVISOR', 'Supervisor', 3)] }))

    const result = await fetchRoles('token', {
      page: 1,
      rowsPerPage: 2,
      filterValue: 'u',
      sortDescriptor: { column: 'userCount', direction: 'descending' },
    })

    expect(result.ok && result.value.items.map(item => item.code)).toEqual(['USUARIO', 'SUPERVISOR'])
    expect(result.ok && result.value.total).toBe(2)
  })

  test('al editar una paramétrica envía solo los campos que el backend permite cambiar', async () => {
    const calls = mockBackend(() => ({
      body: { id: user.id, group: 'DOCUMENT_TYPE', code: 'CI', name: 'CI', description: null, sortOrder: 1, isActive: true, createdAt: '' },
    }))

    await saveParameter('token', { id: user.id, group: 'DOCUMENT_TYPE', code: 'CI', name: 'CI', description: '', sortOrder: 1 })

    expect(calls[0]).toMatchObject({ method: 'PATCH', body: { name: 'CI', description: null, sortOrder: 1 } })
  })
})

describe('formularios de administración', () => {
  const issues = (result: { success: boolean; error?: { issues: Array<{ path: PropertyKey[] }> } }) =>
    result.error?.issues.map(issue => issue.path.join('.')) ?? []

  test('el usuario exige tipo y número de documento juntos y acepta crear sin contraseña', () => {
    expect(issues(userFormSchema.safeParse({ ...userInput, documentNumber: '1234567' }))).toEqual(['documentType'])
    expect(issues(userFormSchema.safeParse({ ...userInput, documentType: 'CI' }))).toEqual(['documentNumber'])
    expect(userFormSchema.safeParse({ ...userInput, documentType: 'CI', documentNumber: '1234567-1a' }).data?.documentNumber).toBe(
      '1234567-1A'
    )
    expect(userFormSchema.safeParse(userInput).success).toBe(true)
    expect(issues(userFormSchema.safeParse({ ...userInput, password: 'sinsimbolo1A' }))).toEqual(['password'])
    expect(userFormSchema.parse({ ...userInput, email: ' Ana@Example.com ' }).email).toBe('ana@example.com')
    expect(issues(userFormSchema.safeParse({ ...userInput, birthDate: today(getLocalTimeZone()).add({ days: 1 }) }))).toEqual(['birthDate'])
  })

  test('el código de rol se normaliza a mayúsculas y respeta el formato del backend', () => {
    const base = { name: 'Supervisor', description: '', permissions: [] }
    expect(roleFormSchema.parse({ ...base, code: ' supervisor_2 ' }).code).toBe('SUPERVISOR_2')
    expect(roleFormSchema.safeParse({ ...base, code: '2SUPERVISOR' }).success).toBe(false)
  })
})
