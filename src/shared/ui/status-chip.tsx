import { Chip } from '@heroui/react'

/** Punto de color más texto: el estado nunca se comunica solo con color. */
export function StatusChip({ isActive }: { isActive: boolean }) {
  return (
    <Chip className="gap-1.5" color={isActive ? 'success' : 'default'} size="sm" variant="soft">
      <span aria-hidden className={`size-1.5 rounded-full ${isActive ? 'bg-success' : 'bg-muted'}`} />
      {isActive ? 'Activo' : 'Inactivo'}
    </Chip>
  )
}
