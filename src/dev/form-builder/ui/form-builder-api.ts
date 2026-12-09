import type { FormBuilderProject, FormContractFields, FormContractName, FormDeletionPlan, FormFilePlan } from '../core/file-plan'
import type { FormCompatibility } from '../core/form-compatibility'
import type { FormSpec } from '../core/form-spec'

export async function devToolsRequest<T>(endpoint: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${endpoint}${path}`, {
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    method: body === undefined ? 'GET' : 'POST',
  })
  const payload = (await response.json().catch(() => ({}))) as { message?: string }

  if (!response.ok) {
    throw new Error(payload.message || `El editor respondió con ${response.status}.`)
  }

  return payload as T
}

const request = <T>(path: string, body?: unknown) => devToolsRequest<T>('/__form-builder', path, body)

export const formBuilderApi = {
  apply(spec: FormSpec, expectedHashes: Record<string, string>) {
    return request<{ notes: string[]; written: string[] }>('/apply', { expectedHashes, spec })
  },
  compatibility(spec: FormSpec) {
    return request<FormCompatibility>('/compatibility', { spec })
  },
  contractFields(endpoint: string) {
    return request<FormContractFields>(`/contract-fields?${new URLSearchParams({ endpoint })}`)
  },
  contractNames(feature: string, name: string, endpoint: string | undefined) {
    const query = new URLSearchParams({ feature, name, ...(endpoint ? { endpoint } : {}) })
    return request<FormContractName[]>(`/contract-names?${query}`)
  },
  deleteForm(feature: string, name: string, expectedHashes: Record<string, string>) {
    return request<{ changed: string[]; notes: string[] }>('/delete', { expectedHashes, feature, name })
  },
  loadProject() {
    return request<FormBuilderProject>('/project')
  },
  loadSpec(feature: string, name: string) {
    const query = new URLSearchParams({ feature, name })
    return request<{ spec: FormSpec }>(`/spec?${query}`)
  },
  plan(spec: FormSpec) {
    return request<FormFilePlan>('/plan', { spec })
  },
  planDeletion(feature: string, name: string) {
    return request<FormDeletionPlan>('/delete-plan', { feature, name })
  },
}
