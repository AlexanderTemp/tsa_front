import { ZodError, type ZodType } from 'zod'
import { satisfiesAccessRule } from '../../shared/core/access'
import type {
  InferActionError,
  InferActionInput,
  InferActionParsedInput,
  InferActionSuccess,
  ProtectedActionContract,
  PublicActionContract,
} from '../../shared/core/action-contract'
import type { ActionResult, ErrorState } from '../../shared/core/types/action.types'
import type { SessionUser } from '../../shared/core/types/auth.types'
import {
  AUTH_REQUIRED_MESSAGE,
  AUTH_SERVICE_UNAVAILABLE_MESSAGE,
  FORBIDDEN_MESSAGE,
  GENERIC_ERROR_MESSAGE,
  INVALID_DATA_MESSAGE,
} from '../../shared/messages/common'
import { getToken } from './auth.utils'
import { verifyBackendSession } from './auth-session'
import { logger } from './logger'
import { currentRequestId } from './request-context'
import { validateSchema } from './validation.utils'

function toErrorState(error: unknown, actionName: string): ErrorState {
  if (error instanceof ZodError) {
    return {
      status: 'error',
      code: 400,
      message: INVALID_DATA_MESSAGE,
      errors: error.issues.map(issue => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    }
  }

  // Solo contexto operativo: nunca registrar la entrada, cookies ni tokens de la acción.
  logger.error(error instanceof Error ? error : new Error(String(error)), { actionName, requestId: currentRequestId() })

  return {
    status: 'error',
    code: 500,
    message: process.env.NODE_ENV !== 'production' && error instanceof Error ? error.message : GENERIC_ERROR_MESSAGE,
  }
}

type ProtectedContractHandler<Contract extends ProtectedActionContract<string, unknown, unknown, unknown>> = (
  input: InferActionParsedInput<Contract>,
  token: string,
  request: Request | undefined,
  user: SessionUser
) => Promise<ActionResult<InferActionSuccess<Contract>, InferActionError<Contract>>>

type PublicContractHandler<Contract extends PublicActionContract<string, unknown, unknown, unknown>> = (
  input: InferActionParsedInput<Contract>,
  request?: Request
) => Promise<ActionResult<InferActionSuccess<Contract>, InferActionError<Contract>>>

async function resolveActionInput<Input>(input: unknown, inputSchema?: ZodType<Input>) {
  if (inputSchema) {
    return validateSchema(input, inputSchema)
  }

  return undefined
}

export function protectedAction<Contract extends ProtectedActionContract<string, unknown, unknown, unknown>>(
  contract: Contract,
  handler: ProtectedContractHandler<Contract>
) {
  return async (
    rawInput?: InferActionInput<Contract>,
    request?: Request
  ): Promise<ActionResult<InferActionSuccess<Contract>, InferActionError<Contract>>> => {
    try {
      const token = getToken(request)
      if (!token) {
        return {
          status: 'error',
          code: 401,
          message: AUTH_REQUIRED_MESSAGE,
        }
      }

      const session = await verifyBackendSession(token)
      if (session.status === 'invalid') {
        return {
          status: 'error',
          code: 401,
          message: AUTH_REQUIRED_MESSAGE,
        }
      }

      if (session.status === 'unavailable') {
        return {
          status: 'error',
          code: 503,
          message: AUTH_SERVICE_UNAVAILABLE_MESSAGE,
        }
      }

      if (!satisfiesAccessRule({ role: session.user.activeRole.code, permissions: session.user.permissions }, contract)) {
        return {
          status: 'error',
          code: 403,
          message: FORBIDDEN_MESSAGE,
        }
      }

      const input = (await resolveActionInput(rawInput, contract.inputSchema)) as InferActionParsedInput<Contract>
      return await handler(input, token, request, session.user)
    } catch (error) {
      return toErrorState(error, contract.name) as ActionResult<InferActionSuccess<Contract>, InferActionError<Contract>>
    }
  }
}

export function publicAction<Contract extends PublicActionContract<string, unknown, unknown, unknown>>(
  contract: Contract,
  handler: PublicContractHandler<Contract>
) {
  return async (
    rawInput?: InferActionInput<Contract>,
    request?: Request
  ): Promise<ActionResult<InferActionSuccess<Contract>, InferActionError<Contract>>> => {
    try {
      const input = (await resolveActionInput(rawInput, contract.inputSchema)) as InferActionParsedInput<Contract>
      return await handler(input, request)
    } catch (error) {
      return toErrorState(error, contract.name) as ActionResult<InferActionSuccess<Contract>, InferActionError<Contract>>
    }
  }
}
