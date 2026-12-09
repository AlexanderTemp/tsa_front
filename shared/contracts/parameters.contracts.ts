import { defineProtectedActionContract } from '../core/action-contract'
import { loadParameterOptionsSchema, type ParameterGroupOption, type ParameterOption } from '../schemas/core/parameter-options.schema'

const parameterActionContracts = {
  loadGroups: defineProtectedActionContract<{ data: ParameterGroupOption[] }>()({
    name: 'parameters.loadGroups',
  }),
  loadOptions: defineProtectedActionContract<{ data: ParameterOption[] }>()({
    name: 'parameters.loadOptions',
    inputSchema: loadParameterOptionsSchema,
  }),
} as const

export { parameterActionContracts }
export default parameterActionContracts
