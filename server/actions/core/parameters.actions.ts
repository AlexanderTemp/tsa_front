import { z } from 'zod'
import { parameterActionContracts } from '../../../shared/contracts/parameters.contracts'
import { parameterGroupOptionSchema, parameterOptionSchema } from '../../../shared/schemas/core/parameter-options.schema'
import { nbaseResponse } from '../../utils/nbase-api'
import { nbaseRequest, toActionResult } from '../../utils/nbase-client'
import { protectedAction } from '../../utils/server-action.utils'

const parameterResponse = nbaseResponse('ParameterResponseDto', parameterOptionSchema)
const parameterGroupResponse = nbaseResponse('ParameterGroupResponseDto', parameterGroupOptionSchema)

export const loadGroups = protectedAction(parameterActionContracts.loadGroups, async (_input, token) =>
  toActionResult(
    await nbaseRequest(token, { method: 'GET', path: '/parameters/groups' }, z.array(parameterGroupResponse)),
    'Grupos cargados correctamente.'
  )
)

// El catálogo por grupo está disponible para cualquier sesión; la administración conserva sus permisos propios.
export const loadOptions = protectedAction(parameterActionContracts.loadOptions, async ({ group }, token) =>
  toActionResult(
    await nbaseRequest(token, { method: 'GET', path: '/parameters/groups/{group}', params: { group } }, z.array(parameterResponse)),
    'Opciones cargadas correctamente.'
  )
)

export default {
  [parameterActionContracts.loadGroups.name]: loadGroups,
  [parameterActionContracts.loadOptions.name]: loadOptions,
}
