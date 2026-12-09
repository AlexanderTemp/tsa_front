import { BaseEdge, type Edge, type EdgeProps } from '@xyflow/react'
import type { FlowWaypoint } from '../core/flow-graph'

export type FlowMapEdge = Edge<{ waypoints: FlowWaypoint[] }, 'routed'>

type Point = { x: number; y: number }

const curve = (from: Point, to: Point) => {
  const handle = (to.x - from.x) / 2
  return ` C ${from.x + handle} ${from.y}, ${to.x - handle} ${to.y}, ${to.x} ${to.y}`
}

/** Curva entre columnas que cruza en recto los huecos reservados por el layout. */
export function RoutedEdge({ data, markerEnd, sourceX, sourceY, style, targetX, targetY }: EdgeProps<FlowMapEdge>) {
  let current: Point = { x: sourceX, y: sourceY }
  let path = `M ${sourceX} ${sourceY}`

  for (const waypoint of data?.waypoints ?? []) {
    path += `${curve(current, { x: waypoint.x1, y: waypoint.y })} L ${waypoint.x2} ${waypoint.y}`
    current = { x: waypoint.x2, y: waypoint.y }
  }

  return <BaseEdge markerEnd={markerEnd} path={path + curve(current, { x: targetX, y: targetY })} style={style} />
}
