import { Handle, type Node, type NodeProps, Position } from '@xyflow/react'
import type { FormBuilderIconName } from '../../form-builder/core/icon-names'
import { DevIcon } from '../../form-builder/ui/dev-icon'
import { type FlowContractIssue, type FlowDropState, type FlowNode, type FlowNodeKind, flowNodeKindLabels } from '../core/flow-graph'

export type FlowMapNode = Node<
  {
    canConnect: boolean
    contractIssue: FlowContractIssue | null
    drop: FlowDropState | null
    isDimmed: boolean
    isSelected: boolean
    isUnused: boolean
    node: FlowNode
  },
  'flow'
>

export const contractIssueLabels: Record<FlowContractIssue['status'], { className: string; label: string }> = {
  incompatible: { className: 'text-danger', label: 'Incompatible' },
  warning: { className: 'text-warning', label: 'Revisar contrato' },
}

export const flowKindStyles: Record<FlowNodeKind, { className: string; icon: FormBuilderIconName }> = {
  action: { className: 'text-warning', icon: 'block:action' },
  endpoint: { className: 'text-muted', icon: 'server' },
  form: { className: 'text-success', icon: 'form' },
  modal: { className: 'text-accent', icon: 'block:modal' },
  page: { className: 'text-foreground', icon: 'block:page' },
  table: { className: 'text-agetic-cyan', icon: 'block:table' },
}

export function FlowNodeCard({ data }: NodeProps<FlowMapNode>) {
  const { canConnect, contractIssue, drop, isDimmed, isSelected, isUnused, node } = data
  const isDropTarget = drop?.state === 'target' || drop?.state === 'warning'
  const style = flowKindStyles[node.kind]
  const extraRoutes = (node.routes?.length ?? 0) - 1

  return (
    <div
      className={`w-60 cursor-pointer rounded-(--card-radius) border bg-(--flow-node-background) px-3 py-2 shadow-(--surface-shadow-0) transition-opacity ${
        drop?.state === 'target'
          ? 'border-success ring-2 ring-success/30'
          : drop?.state === 'warning'
            ? 'border-warning ring-2 ring-warning/30'
            : isSelected
              ? 'border-accent ring-2 ring-accent/30'
              : 'border-separator'
      } ${isDimmed || (drop?.state === 'blocked' && !drop.note) ? 'opacity-25' : drop?.state === 'blocked' ? 'opacity-60' : ''}`}
    >
      {node.kind !== 'page' ? <Handle isConnectable={false} position={Position.Left} type="target" /> : null}
      {isDropTarget ? (
        <Handle
          className="inset-0! size-auto! transform-none! rounded-(--card-radius)! border-0! bg-transparent!"
          id="drop"
          isConnectableStart={false}
          position={Position.Left}
          type="target"
        />
      ) : null}
      <span className="flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.06em] text-muted">
        <DevIcon className={style.className} name={style.icon} size={13} />
        {flowNodeKindLabels[node.kind]}
        {contractIssue ? (
          <span className={`ml-auto normal-case tracking-normal ${contractIssueLabels[contractIssue.status].className}`}>
            {contractIssueLabels[contractIssue.status].label}
          </span>
        ) : isUnused ? (
          <span className="ml-auto normal-case tracking-normal text-warning">Sin conexiones</span>
        ) : null}
      </span>
      <span className="block truncate text-[13px] font-semibold text-foreground">{node.label}</span>
      {node.sublabel ? (
        <span className="block truncate font-mono text-[11px] text-muted">
          {node.sublabel}
          {extraRoutes > 0 ? ` (+${extraRoutes})` : ''}
        </span>
      ) : null}
      {drop?.note ? (
        <span className={`mt-1 block truncate text-[11px] ${drop.state === 'warning' ? 'text-warning' : 'text-danger'}`} title={drop.note}>
          {drop.note}
        </span>
      ) : null}
      {node.kind !== 'endpoint' ? (
        <Handle
          className={canConnect ? 'size-3! border-2! border-(--flow-node-background)! bg-success!' : undefined}
          isConnectable={canConnect}
          position={Position.Right}
          title={canConnect ? 'Arrastrar hasta una action o un endpoint' : undefined}
          type="source"
        />
      ) : null}
    </div>
  )
}
