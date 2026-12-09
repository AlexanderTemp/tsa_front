import { useEffect, useState } from 'react'
import type { FormContractFields, FormContractName } from '../core/file-plan'
import type { FormSpec } from '../core/form-spec'
import { formBuilderApi } from './form-builder-api'

type ContractFieldsState = { endpoint: string; error: string | null; result: FormContractFields | null }

export function useContractFields(endpoint: string | null | undefined) {
  const [state, setState] = useState<ContractFieldsState | null>(null)

  useEffect(() => {
    if (!endpoint) return
    let isCurrent = true
    formBuilderApi
      .contractFields(endpoint)
      .then(result => isCurrent && setState({ endpoint, error: null, result }))
      .catch(
        (reason: unknown) =>
          isCurrent && setState({ endpoint, error: reason instanceof Error ? reason.message : String(reason), result: null })
      )
    return () => {
      isCurrent = false
    }
  }, [endpoint])

  const current = endpoint && state?.endpoint === endpoint ? state : null
  return { error: current?.error ?? null, isLoading: Boolean(endpoint) && !current, result: current?.result ?? null }
}

/** Nombres del contrato de los destinos del formulario; sin destino conocido, ninguno. */
export function useContractNames({ action, feature, name }: Pick<FormSpec, 'action' | 'feature' | 'name'>) {
  const endpoint = action.enabled && action.source === 'endpoint' ? action.endpoint : undefined
  const key = `${feature}/${name}/${endpoint ?? ''}`
  const [state, setState] = useState<{ key: string; names: FormContractName[] } | null>(null)

  useEffect(() => {
    let isCurrent = true
    formBuilderApi
      .contractNames(feature, name, endpoint)
      .then(names => isCurrent && setState({ key, names }))
      .catch(() => isCurrent && setState({ key, names: [] }))
    return () => {
      isCurrent = false
    }
  }, [endpoint, feature, key, name])

  return state?.key === key ? state.names : []
}
