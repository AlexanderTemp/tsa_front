import { z } from 'zod'
import { timestampActionContracts } from '../../../shared/contracts/timestamp.contracts'
import { cancelSubscriptionResultSchema } from '../../../shared/schemas/timestamp/cancel-subscription.schema'
import { changeSubscriptionStatusResultSchema } from '../../../shared/schemas/timestamp/change-subscription-status.schema'
import { loadAvailablePlansResultItemSchema } from '../../../shared/schemas/timestamp/load-available-plans.schema'
import { loadMySubscriptionsResultItemSchema } from '../../../shared/schemas/timestamp/load-my-subscriptions.schema'
import { loadSubscriptionsResultSchema } from '../../../shared/schemas/timestamp/load-subscriptions.schema'
import { registerSignedContractResultSchema } from '../../../shared/schemas/timestamp/register-signed-contract.schema'
import { requestSubscriptionResultSchema } from '../../../shared/schemas/timestamp/request-subscription.schema'
import { rotateApiKeyResultSchema } from '../../../shared/schemas/timestamp/rotate-api-key.schema'
import { fetchPlan, savePlan as savePlanService, setPlanActive as setPlanActiveService } from '../../services/timestamp/plan.service'
import { backendFetch } from '../../utils/backend-client'
import { type NbaseQuery, type NbaseSchema, nbaseResponse } from '../../utils/nbase-api'
import { errorFrom } from '../../utils/nbase-backend'
import { nbaseRequest, toActionResult, toQueryValue } from '../../utils/nbase-client'
import { protectedAction } from '../../utils/server-action.utils'

const loadPlan = protectedAction(timestampActionContracts.loadPlan, async (input, token) =>
  toActionResult(await fetchPlan(token, input), 'Planes de sellado cargados correctamente.')
)

const savePlan = protectedAction(timestampActionContracts.savePlan, async (input, token) =>
  toActionResult(await savePlanService(token, input), 'Registro guardado.')
)

const setPlanActive = protectedAction(timestampActionContracts.setPlanActive, async (input, token) =>
  toActionResult(
    await setPlanActiveService(token, input.id, input.isActive),
    input.isActive ? 'Registro activado.' : 'Registro inactivado.'
  )
)

/** `GET /timestamp/plans/available` de NBase. */
const loadAvailablePlans = protectedAction(timestampActionContracts.loadAvailablePlans, async (_input, token) => {
  const result = await nbaseRequest(
    token,
    { method: 'GET', path: '/timestamp/plans/available' },
    z.array(nbaseResponse('TimestampPlanResponseDto', loadAvailablePlansResultItemSchema))
  )
  return toActionResult(result, 'Planes disponibles cargados.')
})

/** `GET /timestamp/subscriptions/me` de NBase. */
const loadMySubscriptions = protectedAction(timestampActionContracts.loadMySubscriptions, async (_input, token) => {
  const result = await nbaseRequest(
    token,
    { method: 'GET', path: '/timestamp/subscriptions/me' },
    z.array(nbaseResponse('TimestampSubscriptionResponseDto', loadMySubscriptionsResultItemSchema))
  )
  return toActionResult(result, 'Suscripciones cargadas.')
})

/** `POST /timestamp/subscriptions` de NBase. */
const requestSubscription = protectedAction(timestampActionContracts.requestSubscription, async (input, token) => {
  const result = await nbaseRequest(
    token,
    { method: 'POST', path: '/timestamp/subscriptions', body: input satisfies NbaseSchema<'CreateTimestampSubscriptionDto'> },
    nbaseResponse('TimestampSubscriptionResponseDto', requestSubscriptionResultSchema)
  )
  return toActionResult(result, 'Suscripción solicitada. Firme el contrato para activarla.')
})

/** `POST /timestamp/subscriptions/{id}/signature` de NBase. */
const registerSignedContract = protectedAction(timestampActionContracts.registerSignedContract, async (input, token) => {
  const { id, ...body } = input
  const result = await nbaseRequest(
    token,
    {
      method: 'POST',
      path: '/timestamp/subscriptions/{id}/signature',
      params: { id },
      body: body satisfies NbaseSchema<'SignTimestampContractDto'>,
    },
    nbaseResponse('TimestampApiKeyResponseDto', registerSignedContractResultSchema)
  )
  return toActionResult(result, 'Contrato registrado. La suscripción está activa.')
})

/** `POST /timestamp/subscriptions/{id}/api-key` de NBase. */
const rotateApiKey = protectedAction(timestampActionContracts.rotateApiKey, async (input, token) => {
  const result = await nbaseRequest(
    token,
    { method: 'POST', path: '/timestamp/subscriptions/{id}/api-key', params: { id: input.id } },
    nbaseResponse('TimestampApiKeyResponseDto', rotateApiKeyResultSchema)
  )
  return toActionResult(result, 'Credencial renovada.')
})

/** `POST /timestamp/subscriptions/{id}/cancel` de NBase. */
const cancelSubscription = protectedAction(timestampActionContracts.cancelSubscription, async (input, token) => {
  const result = await nbaseRequest(
    token,
    { method: 'POST', path: '/timestamp/subscriptions/{id}/cancel', params: { id: input.id } },
    nbaseResponse('TimestampSubscriptionResponseDto', cancelSubscriptionResultSchema)
  )
  return toActionResult(result, 'Suscripción cancelada.')
})

/** `GET /timestamp/subscriptions` de NBase. */
const loadSubscriptions = protectedAction(timestampActionContracts.loadSubscriptions, async (input, token) => {
  const result = await nbaseRequest(
    token,
    {
      method: 'GET',
      path: '/timestamp/subscriptions',
      query: {
        page: toQueryValue(input.page),
        limit: toQueryValue(input.limit),
        status: toQueryValue(input.status),
      } satisfies NbaseQuery<'/timestamp/subscriptions'>,
    },
    nbaseResponse('TimestampSubscriptionsListResponseDto', loadSubscriptionsResultSchema)
  )
  return toActionResult(result, 'Suscripciones cargadas.')
})

/** `PATCH /timestamp/subscriptions/{id}/status` de NBase. */
const changeSubscriptionStatus = protectedAction(timestampActionContracts.changeSubscriptionStatus, async (input, token) => {
  const { id, ...body } = input
  const result = await nbaseRequest(
    token,
    {
      method: 'PATCH',
      path: '/timestamp/subscriptions/{id}/status',
      params: { id },
      body: body satisfies NbaseSchema<'ChangeTimestampSubscriptionStatusDto'>,
    },
    nbaseResponse('TimestampSubscriptionResponseDto', changeSubscriptionStatusResultSchema)
  )
  return toActionResult(result, 'Estado de la suscripción actualizado.')
})

/** `GET /timestamp/subscriptions/{id}/contract` de NBase: binario, fuera de `nbaseRequest`. */
const downloadContract = protectedAction(timestampActionContracts.downloadContract, async (input, token) => {
  const response = await backendFetch(
    { method: 'GET', path: '/timestamp/subscriptions/{id}/contract', params: { id: input.id } },
    { headers: { authorization: `Bearer ${token}` } }
  )
  if (!response.ok) {
    const { status, message } = errorFrom(response.status, await response.json().catch(() => null))
    return { status: 'error' as const, code: status, message }
  }
  return {
    status: 'success' as const,
    file: await response.blob(),
    fileName: `contrato-sellado-tiempo-${input.id}.pdf`,
  }
})

const timestampServerActions = {
  [timestampActionContracts.downloadContract.name]: downloadContract,
  [timestampActionContracts.changeSubscriptionStatus.name]: changeSubscriptionStatus,
  [timestampActionContracts.loadSubscriptions.name]: loadSubscriptions,
  [timestampActionContracts.cancelSubscription.name]: cancelSubscription,
  [timestampActionContracts.rotateApiKey.name]: rotateApiKey,
  [timestampActionContracts.registerSignedContract.name]: registerSignedContract,
  [timestampActionContracts.requestSubscription.name]: requestSubscription,
  [timestampActionContracts.loadMySubscriptions.name]: loadMySubscriptions,
  [timestampActionContracts.loadAvailablePlans.name]: loadAvailablePlans,
  [timestampActionContracts.loadPlan.name]: loadPlan,
  [timestampActionContracts.savePlan.name]: savePlan,
  [timestampActionContracts.setPlanActive.name]: setPlanActive,
} as const

export default timestampServerActions
