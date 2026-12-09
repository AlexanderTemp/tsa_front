import { Chip, Table, TableLayout, Virtualizer } from '@heroui/react'
import { appIcons } from '@/shared/ui/icon/catalog'
import { DemoSectionCard } from './demo-section-card'

type Person = { city: string; email: string; id: number; name: string; unit: string }

const firstNames = [
  'Ana',
  'Luis',
  'Rosa',
  'Carlos',
  'María',
  'Jorge',
  'Lucía',
  'Pedro',
  'Elena',
  'Diego',
  'Sofía',
  'Miguel',
  'Valeria',
  'Andrés',
]
const lastNames = [
  'Quispe',
  'Mamani',
  'Choque',
  'Flores',
  'Condori',
  'Gutiérrez',
  'Vargas',
  'Rojas',
  'Apaza',
  'Limachi',
  'Ticona',
  'Zeballos',
]
const units = ['Dirección General', 'Tecnologías', 'Recursos Humanos', 'Finanzas', 'Asesoría Legal', 'Planificación', 'Comunicación']
const cities = ['La Paz', 'El Alto', 'Cochabamba', 'Santa Cruz', 'Oruro', 'Potosí', 'Sucre', 'Tarija', 'Trinidad', 'Cobija']
const rowCount = 10_000

const withoutAccents = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

const people: Person[] = Array.from({ length: rowCount }, (_, index) => {
  const firstName = firstNames[index % firstNames.length] as string
  const lastName = lastNames[Math.floor(index / firstNames.length) % lastNames.length] as string

  return {
    city: cities[index % cities.length] as string,
    email: `${withoutAccents(firstName)}.${withoutAccents(lastName)}${index + 1}@ejemplo.gob.bo`,
    id: index + 1,
    name: `${firstName} ${lastName}`,
    unit: units[index % units.length] as string,
  }
})

export function VirtualizedTableExample() {
  return (
    <DemoSectionCard
      actions={<Chip size="sm">{rowCount.toLocaleString('es')} filas</Chip>}
      description="Virtualizer con TableLayout monta solo las filas visibles, de modo que el desplazamiento sigue fluido con miles de registros locales. Requiere una altura fija en Table.Content y un alto de fila conocido."
      icon={appIcons.editor.table}
      title="Tabla virtualizada"
    >
      <Virtualizer layout={TableLayout} layoutOptions={{ headingHeight: 42, rowHeight: 42 }}>
        <Table>
          <Table.ScrollContainer>
            <Table.Content aria-label={`${rowCount} personas de ejemplo`} className="h-105 min-w-190 overflow-auto">
              {/* Virtualizer fija el encabezado al desplazar y los estilos planos dejan las columnas sin fondo. */}
              <Table.Header className="h-full w-full bg-content1!">
                <Table.Column id="id" minWidth={80}>
                  N.º
                </Table.Column>
                <Table.Column id="name" isRowHeader minWidth={200}>
                  Nombre
                </Table.Column>
                <Table.Column id="unit" minWidth={190}>
                  Unidad
                </Table.Column>
                <Table.Column id="city" minWidth={130}>
                  Ciudad
                </Table.Column>
                <Table.Column id="email" minWidth={280}>
                  Correo
                </Table.Column>
              </Table.Header>
              <Table.Body items={people}>
                {person => (
                  <Table.Row>
                    <Table.Cell className="tabular-nums text-muted">{person.id}</Table.Cell>
                    <Table.Cell>{person.name}</Table.Cell>
                    <Table.Cell>{person.unit}</Table.Cell>
                    <Table.Cell>{person.city}</Table.Cell>
                    <Table.Cell className="text-muted">{person.email}</Table.Cell>
                  </Table.Row>
                )}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </Virtualizer>
    </DemoSectionCard>
  )
}
