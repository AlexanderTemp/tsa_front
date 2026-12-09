import { z } from 'zod'
import type { TableResult } from '../../../shared/core/types/table.types'
import { adminRoleSchema } from '../../../shared/schemas/admin/roles.schema'
import {
  type AdminUserRow,
  adminUserSchema,
  type LoadUsersInput,
  type SaveUserInput,
  type UserOptions,
} from '../../../shared/schemas/admin/users.schema'
import { toIsoDate } from '../../../shared/schemas/core/date.schema'
import { type NbaseQuery, type NbaseSchema, type NbaseSortField, nbaseResponse } from '../../utils/nbase-api'
import type { NbaseResult } from '../../utils/nbase-backend'
import { nbaseRequest, paginatedSchema, toPageQuery, toQueryValue } from '../../utils/nbase-client'

const userSortFields: Record<string, NbaseSortField<'/users'>> = {
  name: 'givenNames',
  document: 'documentNumber',
  status: 'isActive',
}

const userResponse = nbaseResponse('UserResponseDto', adminUserSchema)
const usersPageResponse = nbaseResponse('UsersListResponseDto', paginatedSchema(adminUserSchema))
const roleResponse = nbaseResponse('RoleResponseDto', adminRoleSchema)

export async function fetchUsers(token: string, descriptor: LoadUsersInput): Promise<NbaseResult<TableResult<AdminUserRow>>> {
  const result = await nbaseRequest(
    token,
    {
      method: 'GET',
      path: '/users',
      query: {
        ...toPageQuery(descriptor, userSortFields),
        role: descriptor.fetchData?.role,
        isActive: toQueryValue(descriptor.fetchData?.isActive),
      } satisfies NbaseQuery<'/users'>,
    },
    usersPageResponse
  )

  return result.ok ? { ok: true, value: { items: result.value.items, total: result.value.meta.total } } : result
}

export async function fetchUserOptions(token: string): Promise<NbaseResult<UserOptions>> {
  const roles = await nbaseRequest(token, { method: 'GET', path: '/roles' }, z.array(roleResponse))

  // Sin `roles:read` el backend responde 403: la cuenta solo consulta usuarios y el filtro por rol queda vacío.
  if (!roles.ok && roles.status !== 403) return roles
  return {
    ok: true,
    value: {
      roles: roles.ok ? roles.value.filter(role => role.isActive).map(({ code, id, name }) => ({ code, id, name })) : [],
    },
  }
}

// Un campo que la pantalla ocultó llega sin valor y no se envía; uno vacío borra el dato.
const textOrNull = (value: string | undefined) => (value === undefined ? undefined : value || null)

function toPersonalData(input: SaveUserInput) {
  return {
    givenNames: textOrNull(input.givenNames),
    firstSurname: textOrNull(input.firstSurname),
    secondSurname: textOrNull(input.secondSurname),
    birthDate: input.birthDate === undefined ? undefined : input.birthDate ? toIsoDate(input.birthDate) : null,
    phone: textOrNull(input.phone),
  }
}

// El backend exige tipo y número juntos y no permite vaciarlos: sin documento, se omiten.
function toDocument(input: SaveUserInput) {
  return input.documentType && input.documentNumber ? { documentType: input.documentType, documentNumber: input.documentNumber } : {}
}

function hasSameRoles(current: AdminUserRow, roleIds: string[]) {
  return current.roles.length === roleIds.length && roleIds.every((id, index) => current.roles[index].id === id)
}

/**
 * Al actualizar, los datos personales de una cuenta vinculada a Ciudadanía Digital se omiten (el backend los rechaza
 * porque se sincronizan desde allí).
 */
export async function saveUser(token: string, input: SaveUserInput): Promise<NbaseResult<AdminUserRow>> {
  if (!input.id) {
    return nbaseRequest(
      token,
      {
        method: 'POST',
        path: '/users',
        body: {
          email: input.email,
          roleIds: input.roleIds,
          ...(input.password ? { password: input.password } : {}),
          ...toPersonalData(input),
          ...toDocument(input),
          gender: input.gender,
        } satisfies NbaseSchema<'CreateUserDto'>,
      },
      userResponse
    )
  }

  const current = await nbaseRequest(token, { method: 'GET', path: '/users/{id}', params: { id: input.id } }, userResponse)
  if (!current.ok) return current

  return nbaseRequest(
    token,
    {
      method: 'PATCH',
      path: '/users/{id}',
      params: { id: input.id },
      body: {
        email: input.email,
        ...(current.value.ciudadaniaLinked ? {} : toPersonalData(input)),
        ...toDocument(input),
        gender: input.gender,
        ...(!hasSameRoles(current.value, input.roleIds) ? { roleIds: input.roleIds } : {}),
      } satisfies NbaseSchema<'UpdateUserDto'>,
    },
    userResponse
  )
}

export function setUserActive(token: string, id: string, isActive: boolean) {
  return nbaseRequest(
    token,
    { method: 'PATCH', path: '/users/{id}', params: { id }, body: { isActive } satisfies NbaseSchema<'UpdateUserDto'> },
    userResponse
  )
}

export function unlockUser(token: string, id: string) {
  return nbaseRequest(token, { method: 'POST', path: '/users/{id}/unlock', params: { id } }, userResponse)
}

export function deleteUser(token: string, id: string) {
  return nbaseRequest(token, { method: 'DELETE', path: '/users/{id}', params: { id } })
}
