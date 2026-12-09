import type { ActionMapFromRegistry } from './core/action-contract'

/** @public */
export type AppActionContracts = typeof import('./generated/action-contracts.generated').actionContracts
/** @public */
export type AppActionMap = ActionMapFromRegistry<AppActionContracts>
export type Actions = Extract<keyof AppActionMap, string>

export type ActionInput<Name extends keyof AppActionMap> = AppActionMap[Name]['input']
export type ActionSuccess<Name extends keyof AppActionMap> = AppActionMap[Name]['success']
export type ActionError<Name extends keyof AppActionMap> = AppActionMap[Name]['error']
