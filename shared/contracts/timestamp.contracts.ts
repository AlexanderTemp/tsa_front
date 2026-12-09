import { z } from 'zod'
import { defineProtectedActionContract } from '../core/action-contract'
import type { ActionFile } from '../core/types/action.types'
import type { TableResult } from '../core/types/table.types'
import { type CancelSubscriptionResult, cancelSubscriptionSchema } from '../schemas/timestamp/cancel-subscription.schema'
import { type ChangeSubscriptionStatusResult, changeSubscriptionStatusSchema } from '../schemas/timestamp/change-subscription-status.schema'
import { type LoadAvailablePlansResult, loadAvailablePlansSchema } from '../schemas/timestamp/load-available-plans.schema'
import { type LoadMySubscriptionsResult, loadMySubscriptionsSchema } from '../schemas/timestamp/load-my-subscriptions.schema'
import { type LoadSubscriptionsResult, loadSubscriptionsSchema } from '../schemas/timestamp/load-subscriptions.schema'
import type { PlanRow } from '../schemas/timestamp/plan-crud.schema'
import { loadPlanSchema, savePlanSchema, setPlanActiveSchema } from '../schemas/timestamp/plan-crud.schema'
import { type RegisterSignedContractResult, registerSignedContractSchema } from '../schemas/timestamp/register-signed-contract.schema'
import { type RequestSubscriptionResult, requestSubscriptionSchema } from '../schemas/timestamp/request-subscription.schema'
import { type RotateApiKeyResult, rotateApiKeySchema } from '../schemas/timestamp/rotate-api-key.schema'

type LoadPlanPayload = { data: TableResult<PlanRow> }
type SavePlanPayload = { data: PlanRow }

type LoadAvailablePlansPayload = {
  data: LoadAvailablePlansResult
}

type LoadMySubscriptionsPayload = {
  data: LoadMySubscriptionsResult
}

type RequestSubscriptionPayload = {
  data: RequestSubscriptionResult
}

type RegisterSignedContractPayload = {
  data: RegisterSignedContractResult
}

type RotateApiKeyPayload = {
  data: RotateApiKeyResult
}

type CancelSubscriptionPayload = {
  data: CancelSubscriptionResult
}

type LoadSubscriptionsPayload = {
  data: LoadSubscriptionsResult
}

type ChangeSubscriptionStatusPayload = {
  data: ChangeSubscriptionStatusResult
}

const timestampActionContracts = {
  downloadContract: defineProtectedActionContract<ActionFile>()({
    name: 'timestamp.downloadContract',
    inputSchema: z.object({ id: z.uuid() }),
    responseType: 'file',
  }),
  changeSubscriptionStatus: defineProtectedActionContract<ChangeSubscriptionStatusPayload>()({
    name: 'timestamp.changeSubscriptionStatus',
    inputSchema: changeSubscriptionStatusSchema,
  }),
  loadSubscriptions: defineProtectedActionContract<LoadSubscriptionsPayload>()({
    name: 'timestamp.loadSubscriptions',
    inputSchema: loadSubscriptionsSchema,
  }),
  cancelSubscription: defineProtectedActionContract<CancelSubscriptionPayload>()({
    name: 'timestamp.cancelSubscription',
    inputSchema: cancelSubscriptionSchema,
  }),
  rotateApiKey: defineProtectedActionContract<RotateApiKeyPayload>()({
    name: 'timestamp.rotateApiKey',
    inputSchema: rotateApiKeySchema,
  }),
  registerSignedContract: defineProtectedActionContract<RegisterSignedContractPayload>()({
    name: 'timestamp.registerSignedContract',
    inputSchema: registerSignedContractSchema,
  }),
  requestSubscription: defineProtectedActionContract<RequestSubscriptionPayload>()({
    name: 'timestamp.requestSubscription',
    inputSchema: requestSubscriptionSchema,
  }),
  loadMySubscriptions: defineProtectedActionContract<LoadMySubscriptionsPayload>()({
    name: 'timestamp.loadMySubscriptions',
    inputSchema: loadMySubscriptionsSchema,
  }),
  loadAvailablePlans: defineProtectedActionContract<LoadAvailablePlansPayload>()({
    name: 'timestamp.loadAvailablePlans',
    inputSchema: loadAvailablePlansSchema,
  }),
  loadPlan: defineProtectedActionContract<LoadPlanPayload>()({
    name: 'timestamp.loadPlan',
    inputSchema: loadPlanSchema,
    permissions: ['timestamp:manage'],
  }),
  savePlan: defineProtectedActionContract<SavePlanPayload>()({
    name: 'timestamp.savePlan',
    inputSchema: savePlanSchema,
    permissions: ['timestamp:manage'],
  }),
  setPlanActive: defineProtectedActionContract<SavePlanPayload>()({
    name: 'timestamp.setPlanActive',
    inputSchema: setPlanActiveSchema,
    permissions: ['timestamp:manage'],
  }),
} as const

export { timestampActionContracts }
export default timestampActionContracts
