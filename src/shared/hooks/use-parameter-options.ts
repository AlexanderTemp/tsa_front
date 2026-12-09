import { parameterGroupSchema } from '@shared/schemas/core/parameter-options.schema'
import useSWR from 'swr'
import { createServerAction } from '@/shared/lib/client-action'

const loadParameterOptions = createServerAction('parameters.loadOptions')
const loadParameterGroups = createServerAction('parameters.loadGroups')

export const requiresSession = (error: unknown) => error instanceof Error && error.cause === 401

export function useParameterGroups() {
  return useSWR('parameter-groups', async () => {
    const result = await loadParameterGroups()
    if (result.status === 'error') throw new Error(result.message, { cause: result.code })
    return result.data
  })
}

export function useParameterOptions(group: string) {
  const parsed = parameterGroupSchema.safeParse(group)
  return useSWR(parsed.success ? ['parameter-options', parsed.data] : null, async ([, code]) => {
    const result = await loadParameterOptions({ group: code })
    if (result.status === 'error') throw new Error(result.message, { cause: result.code })
    return result.data
  })
}
