import { defineProtectedActionContract } from '../core/action-contract'
import type { TableResult } from '../core/types/table.types'
import type { InboxExtraData, InboxMessageRow } from '../schemas/demo/inbox.schema'
import { loadInboxSchema, moveInboxMessageSchema, setInboxReadSchema } from '../schemas/demo/inbox.schema'

const demoActionContracts = {
  demoLoadInbox: defineProtectedActionContract<{ data: TableResult<InboxMessageRow, InboxExtraData> }>()({
    name: 'demo.loadInbox',
    inputSchema: loadInboxSchema,
  }),
  demoSetInboxRead: defineProtectedActionContract<{ data: InboxMessageRow }>()({
    name: 'demo.setInboxRead',
    inputSchema: setInboxReadSchema,
  }),
  demoMoveInboxMessage: defineProtectedActionContract<{ data: InboxMessageRow }>()({
    name: 'demo.moveInboxMessage',
    inputSchema: moveInboxMessageSchema,
  }),
} as const

export { demoActionContracts }
export default demoActionContracts
