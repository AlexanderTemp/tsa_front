import { devToolsRequest } from '../../form-builder/ui/form-builder-api'
import type { CrudTableKey, CrudTableSyncChoices, CrudTableSyncPlan, FlowGraph, FlowRoute } from '../core/flow-graph'

export const flowMapApi = {
  applyTableSync(table: CrudTableKey, choices: CrudTableSyncChoices, expectedHashes: Record<string, string>) {
    return devToolsRequest<{ written: string[] }>('/__flow-map', '/table-sync/apply', { ...table, choices, expectedHashes })
  },
  loadGraph(routes: FlowRoute[]) {
    return devToolsRequest<FlowGraph>('/__flow-map', '/graph', { routes })
  },
  planTableSync(table: CrudTableKey, choices?: CrudTableSyncChoices) {
    return devToolsRequest<CrudTableSyncPlan>('/__flow-map', '/table-sync', { ...table, choices })
  },
}
