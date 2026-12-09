import type { FormFilePlan } from '../../form-builder/core/file-plan'
import { devToolsRequest } from '../../form-builder/ui/form-builder-api'
import type { FeatureBuilderProject, GenerationRequest } from '../core/generator-options'

const endpoint = '/__feature-builder'

export const featureBuilderApi = {
  apply(request: GenerationRequest, expectedHashes: Record<string, string>) {
    return devToolsRequest<{ written: string[] }>(endpoint, '/apply', { expectedHashes, request })
  },
  loadProject() {
    return devToolsRequest<FeatureBuilderProject>(endpoint, '/project')
  },
  plan(request: GenerationRequest) {
    return devToolsRequest<FormFilePlan>(endpoint, '/plan', { request })
  },
}
