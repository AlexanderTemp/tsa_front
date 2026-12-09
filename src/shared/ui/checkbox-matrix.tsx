import { Checkbox, Table } from '@heroui/react'
import type { ReactNode } from 'react'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'

/** @public */
export type CheckboxMatrixItem = {
  header: ReactNode
  id: string
  /** Texto con el que se nombra cada casilla para lectores de pantalla. */
  label: string
}

type CheckboxMatrixProps = {
  ariaLabel: string
  columns: CheckboxMatrixItem[]
  isChanged?: (rowId: string, columnId: string) => boolean
  isDisabled?: (rowId: string, columnId: string) => boolean
  isSelected: (rowId: string, columnId: string) => boolean
  /** Sin `onToggle` la matriz es de solo lectura. */
  onToggle?: (rowId: string, columnId: string) => void
  rowHeader: ReactNode
  rows: CheckboxMatrixItem[]
  toolbar?: ReactNode
}

// Fondo opaco para tapar las columnas que se desplazan debajo; el resaltado de la fila se pinta encima como imagen.
const stickyCellClassName =
  'sticky left-0 z-10 bg-content1! group-hover:bg-linear-to-r group-hover:from-content2/64 group-hover:to-content2/64'

export function CheckboxMatrix({
  ariaLabel,
  columns,
  isChanged,
  isDisabled,
  isSelected,
  onToggle,
  rowHeader,
  rows,
  toolbar,
}: CheckboxMatrixProps) {
  return (
    <Table>
      {toolbar ? <div className="border-separator border-b p-3">{toolbar}</div> : null}

      <Table.ScrollContainer>
        <Table.Content aria-label={ariaLabel}>
          <Table.Header>
            <Table.Column className="sticky left-0 z-10" id="row-header" isRowHeader>
              {rowHeader}
            </Table.Column>
            {columns.map(column => (
              <Table.Column className="text-center" id={column.id} key={column.id}>
                {column.header}
              </Table.Column>
            ))}
          </Table.Header>
          <Table.Body>
            {rows.map(row => (
              <Table.Row className="group" id={row.id} key={row.id}>
                <Table.Cell className={stickyCellClassName}>
                  <span className="block w-40 sm:w-72">{row.header}</span>
                </Table.Cell>
                {columns.map(column => {
                  const selected = isSelected(row.id, column.id)

                  return (
                    <Table.Cell allowsArrowNavigation focusMode="child" key={column.id}>
                      {onToggle ? (
                        <span className={`mx-auto flex w-fit rounded-lg p-1.5 ${isChanged?.(row.id, column.id) ? 'bg-accent-soft' : ''}`}>
                          <Checkbox
                            aria-label={`${row.label}: ${column.label}`}
                            isDisabled={isDisabled?.(row.id, column.id)}
                            isSelected={selected}
                            onChange={() => onToggle(row.id, column.id)}
                          >
                            <Checkbox.Content>
                              <Checkbox.Control>
                                <Checkbox.Indicator />
                              </Checkbox.Control>
                            </Checkbox.Content>
                          </Checkbox>
                        </span>
                      ) : (
                        <span className="flex justify-center text-muted">
                          {selected ? (
                            <AppIcon className="text-accent" icon={appIcons.status.selected} size={18} />
                          ) : (
                            <span aria-hidden>—</span>
                          )}
                          <span className="sr-only">{selected ? 'Sí' : 'No'}</span>
                        </span>
                      )}
                    </Table.Cell>
                  )
                })}
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  )
}

export type { CheckboxMatrixProps }
