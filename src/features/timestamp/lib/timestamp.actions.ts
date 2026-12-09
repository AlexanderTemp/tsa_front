import { createServerAction } from '@/shared/lib/client-action'
import { createNbaseListFetchAction, createTableFetchAction, createTableMutationAction } from '@/shared/lib/table-action'

export const loadPlanTableAction = createTableFetchAction('timestamp.loadPlan')
export const savePlanAction = createTableMutationAction('timestamp.savePlan', loadPlanTableAction)
export const setPlanActiveAction = createTableMutationAction('timestamp.setPlanActive', loadPlanTableAction)

export const downloadContractAction = createServerAction('timestamp.downloadContract')

export const loadAvailablePlansAction = createServerAction('timestamp.loadAvailablePlans')

export const loadMySubscriptionsAction = createServerAction('timestamp.loadMySubscriptions')

export const requestSubscriptionAction = createServerAction('timestamp.requestSubscription')

export const registerSignedContractAction = createServerAction('timestamp.registerSignedContract')

export const rotateApiKeyAction = createServerAction('timestamp.rotateApiKey')

export const cancelSubscriptionAction = createServerAction('timestamp.cancelSubscription')

export const loadSubscriptionsAction = createServerAction('timestamp.loadSubscriptions')

export const changeSubscriptionStatusAction = createServerAction('timestamp.changeSubscriptionStatus')

export const loadSubscriptionsTableAction = createNbaseListFetchAction('timestamp.loadSubscriptions')
export const changeSubscriptionStatusTableAction = createTableMutationAction(
  'timestamp.changeSubscriptionStatus',
  loadSubscriptionsTableAction
)
export const cancelSubscriptionTableAction = createTableMutationAction('timestamp.cancelSubscription', loadSubscriptionsTableAction)
