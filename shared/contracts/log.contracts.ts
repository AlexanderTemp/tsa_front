import { definePublicActionContract } from '../core/action-contract'
import { logBatchSchema } from '../schemas/core/log.schema'

const logActionContracts = {
  write: definePublicActionContract<{ ok: true }>()({
    name: 'core.log',
    inputSchema: logBatchSchema,
  }),
} as const

export { logActionContracts }
export default logActionContracts
