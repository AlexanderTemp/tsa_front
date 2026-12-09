import { createTableFetchAction, createTableMutationAction } from '@/shared/lib/table-action'

export const loadInboxTableAction = createTableFetchAction('demo.loadInbox')
export const setInboxReadAction = createTableMutationAction('demo.setInboxRead', loadInboxTableAction)
export const moveInboxMessageAction = createTableMutationAction('demo.moveInboxMessage', loadInboxTableAction)
