import type { StatusFilter } from '@/shared/lib/status-filter'
import { SelectField } from '@/shared/ui/form/select-field'

const statusFilterOptions: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: 'Todos los estados' },
  { id: 'active', label: 'Activos' },
  { id: 'inactive', label: 'Inactivos' },
]

export function StatusFilterSelect({ onChange, value }: { onChange: (value: StatusFilter) => void; value: StatusFilter }) {
  return (
    <SelectField
      ariaLabel="Filtrar por estado"
      onChange={next => onChange(next as StatusFilter)}
      options={statusFilterOptions}
      value={value}
    />
  )
}
