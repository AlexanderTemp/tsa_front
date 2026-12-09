import { devToolsRequest } from '../../form-builder/ui/form-builder-api'
import type { ContractCheckResult } from '../core/openapi-contract'

export const contractCheckerApi = {
  loadReport() {
    return devToolsRequest<ContractCheckResult>('/__nbase-contract', '/report')
  },
}
