import { describe, expect, test } from 'bun:test'
import { z } from 'zod'
import { protectedAction, publicAction } from '../server/utils/server-action.utils'
import { createActionContractRegistry, defineProtectedActionContract, definePublicActionContract } from '../shared/core/action-contract'
import type { ActionFile } from '../shared/core/types/action.types'
import { createServerAction } from '../src/shared/lib/client-action'

describe('action contract registry', () => {
  test('indexes contracts by their full names across groups with repeated local keys', () => {
    const accounts = {
      load: definePublicActionContract<{ value: string }>()({ name: 'accounts.load' }),
    }
    const reports = {
      load: defineProtectedActionContract<{ value: string }>()({ name: 'reports.load' }),
    }

    const registry = createActionContractRegistry(accounts, reports)

    expect(registry['accounts.load']).toBe(accounts.load)
    expect(registry['reports.load']).toBe(reports.load)
    expect(Object.keys(registry)).toEqual(['accounts.load', 'reports.load'])

    const accountName: 'accounts.load' = registry['accounts.load'].name
    const reportName: 'reports.load' = registry['reports.load'].name
    void [accountName, reportName]
    // @ts-expect-error el registry usa nombres completos, no las claves locales repetidas
    registry.load
  })

  test('throws when two groups contain the same full contract name', () => {
    const first = { load: definePublicActionContract<{ value: string }>()({ name: 'accounts.load' }) }
    const second = { refresh: defineProtectedActionContract<{ value: string }>()({ name: 'accounts.load' }) }

    expect(() => createActionContractRegistry(first, second)).toThrow('Contrato de action duplicado: accounts.load')
  })
})

// Verificación de tipos: `bun run check:types` falla si alguna de estas expresiones deja de ser un error.
export function verifyActionContractTypes() {
  const transformed = definePublicActionContract<{ accepted: true }>()({
    name: 'types.transformed',
    inputSchema: z.object({ value: z.string().transform(value => value.length), label: z.string().default('default') }),
  })
  const inferredName: 'types.transformed' = transformed.name
  // @ts-expect-error el nombre conserva su literal
  const incorrectName: 'types.other' = transformed.name

  const transformedAction = publicAction(transformed, async input => {
    const transformedValue: number = input.value
    const defaultedLabel: string = input.label
    // @ts-expect-error el handler recibe z.output del schema
    const unparsedValue: string = input.value
    void [transformedValue, defaultedLabel, unparsedValue]
    return { status: 'success', accepted: true as const }
  })
  transformedAction({ value: '42' })
  // @ts-expect-error el caller recibe z.input del schema
  transformedAction({ value: 42, label: 'custom' })

  const noInput = defineProtectedActionContract<{ accepted: true }>()({ name: 'types.noInput' })
  const inferredNoInputName: 'types.noInput' = noInput.name
  void [inferredName, incorrectName, inferredNoInputName]

  const noInputAction = protectedAction(noInput, async input => {
    const absentInput: undefined = input
    // @ts-expect-error el handler recibe undefined cuando el contrato no define schema
    const invalidInput = input.value
    void [absentInput, invalidInput]
    return { status: 'success', accepted: true as const }
  })
  noInputAction()
  noInputAction(undefined)
  // @ts-expect-error un contrato sin schema no acepta payload del caller
  noInputAction({ value: 'unexpected' })

  // @ts-expect-error debe declararse el tipo de respuesta de la action
  definePublicActionContract()({ name: 'types.missingPublicResponse' })
  // @ts-expect-error debe declararse el tipo de respuesta de la action
  defineProtectedActionContract()({ name: 'types.missingProtectedResponse' })

  const numericOutput = definePublicActionContract<{ count: number }>()({ name: 'types.output' })
  // @ts-expect-error el handler debe devolver el tipo de respuesta declarado
  publicAction(numericOutput, async () => ({ status: 'success', count: 'wrong' }))

  const publicFile = definePublicActionContract<ActionFile>()({ name: 'types.publicFile', responseType: 'file' })
  const protectedFile = defineProtectedActionContract<ActionFile>()({
    name: 'types.protectedFile',
    inputSchema: z.object({ id: z.string() }),
    permissions: ['users:read'],
    responseType: 'file',
  })
  const publicFileResponseType: 'file' = publicFile.responseType
  const protectedFileResponseType: 'file' = protectedFile.responseType
  const defaultFileResponse = definePublicActionContract<ActionFile>()({ name: 'types.defaultFileResponse' })
  const defaultFileResponseType: 'json' = defaultFileResponse.responseType
  void [publicFileResponseType, protectedFileResponseType, defaultFileResponseType]

  const fileWithRequiredExtra = definePublicActionContract<ActionFile & { source: string }>()({
    name: 'types.fileWithRequiredExtra',
    // @ts-expect-error file responses must be exactly ActionFile in both directions
    responseType: 'file',
  })
  const nonFileResponse = defineProtectedActionContract<{ count: number }>()({
    name: 'types.nonFileResponse',
    permissions: ['users:read'],
    // @ts-expect-error JSON payloads cannot use the file transport
    responseType: 'file',
  })
  void [fileWithRequiredExtra, nonFileResponse]
}

export function verifyGeneratedClientActionTypes() {
  const loginAction = createServerAction('auth.login')
  loginAction({ email: 'persona@example.com', password: 'secret' })

  // @ts-expect-error el nombre debe existir en el registry generado
  createServerAction('auth.doesNotExist')
  // @ts-expect-error el payload se valida con la entrada de auth.login
  loginAction({ email: 'persona@example.com', password: 42 })
  // @ts-expect-error auth.login requiere un payload
  loginAction()
}
