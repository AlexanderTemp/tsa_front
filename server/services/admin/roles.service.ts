import { z } from 'zod'
import type { TableResult } from '../../../shared/core/types/table.types'
import {
  type AdminRoleRow,
  administratorRoleCode,
  adminRoleSchema,
  type LoadRolesInput,
  type PermissionMatrix,
  permissionSchema,
  type SaveRoleInput,
} from '../../../shared/schemas/admin/roles.schema'
import { type NbaseSchema, nbaseResponse } from '../../utils/nbase-api'
import type { NbaseResult } from '../../utils/nbase-backend'
import { nbaseRequest } from '../../utils/nbase-client'

const roleResponse = nbaseResponse('RoleResponseDto', adminRoleSchema)
const permissionResponse = nbaseResponse('PermissionDto', permissionSchema)

// Los códigos se eligen del catálogo que devuelve `GET /roles/permissions` y el backend valida cada uno.
const toPermissions = (codes: string[]) => codes as NbaseSchema<'CreateRoleDto'>['permissions']

const sortableColumns = new Set<string>(['code', 'name', 'userCount'])

function fetchAllRoles(token: string) {
  return nbaseRequest(token, { method: 'GET', path: '/roles' }, z.array(roleResponse))
}

export async function fetchRoles(token: string, descriptor: LoadRolesInput): Promise<NbaseResult<TableResult<AdminRoleRow>>> {
  const result = await fetchAllRoles(token)
  if (!result.ok) return result

  const filter = descriptor.filterValue.trim().toLowerCase()
  let rows = result.value.filter(role => !filter || `${role.code} ${role.name} ${role.description ?? ''}`.toLowerCase().includes(filter))

  const column = descriptor.sortDescriptor?.column
  if (column && sortableColumns.has(column)) {
    const direction = descriptor.sortDescriptor?.direction === 'descending' ? -1 : 1
    const key = column as 'code' | 'name' | 'userCount'
    rows = rows.toSorted(
      (a, b) => (typeof a[key] === 'number' ? Number(a[key]) - Number(b[key]) : String(a[key]).localeCompare(String(b[key]))) * direction
    )
  }

  const start = (descriptor.page - 1) * descriptor.rowsPerPage
  return { ok: true, value: { items: rows.slice(start, start + descriptor.rowsPerPage), total: rows.length } }
}

export function fetchPermissions(token: string) {
  return nbaseRequest(token, { method: 'GET', path: '/roles/permissions' }, z.array(permissionResponse))
}

export async function fetchPermissionMatrix(token: string): Promise<NbaseResult<PermissionMatrix>> {
  const [roles, permissions] = await Promise.all([fetchAllRoles(token), fetchPermissions(token)])
  if (!roles.ok) return roles
  if (!permissions.ok) return permissions
  return { ok: true, value: { permissions: permissions.value, roles: roles.value } }
}

export async function saveRole(token: string, input: SaveRoleInput): Promise<NbaseResult<AdminRoleRow>> {
  if (!input.id) {
    if (input.code === undefined) return { ok: false, status: 400, message: 'Falta el código del rol.' }

    return nbaseRequest(
      token,
      {
        method: 'POST',
        path: '/roles',
        body: {
          code: input.code,
          name: input.name,
          ...(input.description ? { description: input.description } : {}),
          permissions: toPermissions(input.permissions ?? []),
        } satisfies NbaseSchema<'CreateRoleDto'>,
      },
      roleResponse
    )
  }

  return nbaseRequest(
    token,
    {
      method: 'PATCH',
      path: '/roles/{id}',
      params: { id: input.id },
      body: {
        name: input.name,
        description: input.description || null,
        ...(input.code === administratorRoleCode || input.permissions === undefined
          ? {}
          : { permissions: toPermissions(input.permissions) }),
      } satisfies NbaseSchema<'UpdateRoleDto'>,
    },
    roleResponse
  )
}

export function setRoleActive(token: string, id: string, isActive: boolean) {
  return nbaseRequest(
    token,
    { method: 'PATCH', path: '/roles/{id}', params: { id }, body: { isActive } satisfies NbaseSchema<'UpdateRoleDto'> },
    roleResponse
  )
}

export function setRolePermissions(token: string, id: string, permissions: string[]) {
  return nbaseRequest(
    token,
    {
      method: 'PATCH',
      path: '/roles/{id}',
      params: { id },
      body: { permissions: toPermissions(permissions) } satisfies NbaseSchema<'UpdateRoleDto'>,
    },
    roleResponse
  )
}

export function deleteRole(token: string, id: string) {
  return nbaseRequest(token, { method: 'DELETE', path: '/roles/{id}', params: { id } })
}
