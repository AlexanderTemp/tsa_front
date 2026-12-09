import type { input, output, ZodType } from 'zod'
import type { AccessRule } from './access'
import type { ActionFile } from './types/action.types'

/** @public */
export type ActionAccess = 'public' | 'protected'
export type ActionResponseType = 'json' | 'file'
type ResponseTypeFor<Success> = 'json' | ([Success] extends [ActionFile] ? ([ActionFile] extends [Success] ? 'file' : never) : never)

type ActionContractBase<Name extends string, Access extends ActionAccess, Input, Success, Error, ParsedInput> = {
  name: Name
  access: Access
  responseType?: ActionResponseType
  inputSchema?: ZodType<ParsedInput, Input>
  __types?: {
    input: Input
    parsedInput: ParsedInput
    success: Success
    error: Error
  }
}

export type PublicActionContract<
  Name extends string,
  Input,
  Success,
  Error = Record<string, unknown>,
  ParsedInput = Input,
> = ActionContractBase<Name, 'public', Input, Success, Error, ParsedInput>

export type ProtectedActionContract<
  Name extends string,
  Input,
  Success,
  Error = Record<string, unknown>,
  ParsedInput = Input,
> = ActionContractBase<Name, 'protected', Input, Success, Error, ParsedInput> & AccessRule

/** @public */
export type AnyActionContract =
  | PublicActionContract<string, unknown, unknown, unknown>
  | ProtectedActionContract<string, unknown, unknown, unknown>

export type ActionContractRegistry = Record<string, AnyActionContract>

export type InferActionInput<Contract extends AnyActionContract> = NonNullable<Contract['__types']>['input']

export type InferActionParsedInput<Contract extends AnyActionContract> = NonNullable<Contract['__types']>['parsedInput']

export type InferActionSuccess<Contract extends AnyActionContract> = NonNullable<Contract['__types']>['success']

export type InferActionError<Contract extends AnyActionContract> = NonNullable<Contract['__types']>['error']

type RegistryContractUnion<Registry extends ActionContractRegistry> = Registry[keyof Registry]

export type ActionMapFromRegistry<Registry extends ActionContractRegistry> = {
  [Name in RegistryContractUnion<Registry>['name']]: {
    access: Extract<RegistryContractUnion<Registry>, { name: Name }>['access']
    input: InferActionInput<Extract<RegistryContractUnion<Registry>, { name: Name }>>
    success: InferActionSuccess<Extract<RegistryContractUnion<Registry>, { name: Name }>>
    error: InferActionError<Extract<RegistryContractUnion<Registry>, { name: Name }>>
  }
}

type RequireSuccessType<Success> = [Success] extends [never] ? [message: 'Indicar el tipo de respuesta de la action'] : []

export function definePublicActionContract<Success extends object = never, Error = Record<string, unknown>>(
  ..._requireSuccessType: RequireSuccessType<Success>
) {
  function define<Name extends string, Schema extends ZodType, ResponseType extends ResponseTypeFor<Success> = 'json'>(config: {
    name: Name
    inputSchema: Schema
    responseType?: ResponseType
  }): PublicActionContract<Name, input<Schema>, Success, Error, output<Schema>> & { responseType: ResponseType }
  function define<Name extends string, ResponseType extends ResponseTypeFor<Success> = 'json'>(config: {
    name: Name
    inputSchema?: never
    responseType?: ResponseType
  }): PublicActionContract<Name, undefined, Success, Error> & { responseType: ResponseType }
  function define(config: {
    name: string
    inputSchema?: ZodType
    responseType?: ActionResponseType
  }): PublicActionContract<string, unknown, Success, Error> {
    return { ...config, access: 'public', responseType: config.responseType ?? 'json' }
  }

  return define
}

export function defineProtectedActionContract<Success extends object = never, Error = Record<string, unknown>>(
  ..._requireSuccessType: RequireSuccessType<Success>
) {
  function define<Name extends string, Schema extends ZodType, ResponseType extends ResponseTypeFor<Success> = 'json'>(
    config: { name: Name; inputSchema: Schema; responseType?: ResponseType } & AccessRule
  ): ProtectedActionContract<Name, input<Schema>, Success, Error, output<Schema>> & { responseType: ResponseType }
  function define<Name extends string, ResponseType extends ResponseTypeFor<Success> = 'json'>(
    config: { name: Name; inputSchema?: never; responseType?: ResponseType } & AccessRule
  ): ProtectedActionContract<Name, undefined, Success, Error> & { responseType: ResponseType }
  function define(
    config: {
      name: string
      inputSchema?: ZodType
      responseType?: ActionResponseType
    } & AccessRule
  ): ProtectedActionContract<string, unknown, Success, Error> {
    return { ...config, access: 'protected', responseType: config.responseType ?? 'json' }
  }

  return define
}

type ContractsIn<Registry> = Registry extends ActionContractRegistry ? Registry[keyof Registry] : never

export function createActionContractRegistry<const Groups extends readonly ActionContractRegistry[]>(...groups: Groups) {
  const registry: ActionContractRegistry = {}
  for (const group of groups) {
    for (const contract of Object.values(group)) {
      if (Object.hasOwn(registry, contract.name)) {
        throw new Error(`Contrato de action duplicado: ${contract.name}`)
      }
      Object.defineProperty(registry, contract.name, { value: contract, enumerable: true })
    }
  }
  return registry as { [Contract in ContractsIn<Groups[number]> as Contract['name']]: Contract }
}
