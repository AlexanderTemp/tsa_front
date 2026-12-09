export type StatusFilter = 'active' | 'all' | 'inactive'

export function toIsActiveFilter(status: StatusFilter) {
  return status === 'all' ? undefined : status === 'active'
}
