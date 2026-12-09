import { afterEach, describe, expect, mock, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useDataTable } from '@/shared/hooks/use-data-table'
import { getPreferencesSnapshot, preferencesActions } from '@/shared/stores/preferences.store'
import { DataTable, type DataTableColumn } from '@/shared/ui/data-table'
import { appIcons } from '@/shared/ui/icon/catalog'

type Persona = {
  id: number
  nombre: string
  rol: string
  correo: string | null
  activo: boolean
  creadoEn: string
}

const personas: Persona[] = [
  { id: 1, nombre: 'Ana Quispe', rol: 'Administradora', correo: 'ana@example.com', activo: true, creadoEn: '2026-04-14' },
  { id: 2, nombre: 'Luis Mamani', rol: 'Editor', correo: null, activo: false, creadoEn: '2026-04-15' },
]

const columns: DataTableColumn<Persona>[] = [
  { id: 'nombre', header: 'Nombre', isRowHeader: true, allowsSorting: true, cell: persona => persona.nombre },
  { id: 'correo', header: 'Correo', cell: persona => persona.correo },
  { type: 'date', id: 'creadoEn', header: 'Creado', value: persona => persona.creadoEn },
  { type: 'status', isActive: persona => persona.activo },
  { type: 'actions', actions: persona => ({ label: persona.nombre, onEdit: () => undefined }) },
]

function PersonasTable({ items = personas, onCreate = () => undefined }: { items?: Persona[]; onCreate?: () => void }) {
  const table = useDataTable({ localItems: items })
  return <DataTable ariaLabel="Personas" columns={columns} createAction={{ label: 'Nueva persona', onPress: onCreate }} table={table} />
}

describe('DataTable', () => {
  afterEach(() => {
    preferencesActions.setOwner(null)
    localStorage.clear()
  })

  test('renderiza filas con el formato de cada tipo de columna', () => {
    render(<PersonasTable />)

    expect(screen.getByRole('grid', { name: 'Personas' })).toBeInTheDocument()
    expect(screen.getByText('Ana Quispe')).toBeInTheDocument()
    expect(screen.getByText('14/04/2026')).toBeInTheDocument()
    expect(screen.getByText('Activo')).toBeInTheDocument()
    expect(screen.getByText('Inactivo')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Acciones para Ana Quispe' })).toBeInTheDocument()
    expect(screen.getByText('1 a 2 de 2 resultados')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Actualizar' })).toBeNull()
  })

  test('las columnas ordenables muestran su indicador y la dirección al ordenar', async () => {
    const { container } = render(<PersonasTable />)
    const header = screen.getByRole('columnheader', { name: 'Nombre' })

    expect(header.querySelector('.table__sortable-column-header')).not.toBeNull()
    expect(screen.getByRole('columnheader', { name: 'Correo' }).querySelector('.table__sortable-column-header')).toBeNull()
    expect(container.querySelector('.table__sortable-column-indicator')).toBeNull()

    await userEvent.click(header)
    expect(container.querySelector('.table__sortable-column-indicator')).toHaveAttribute('data-direction', 'ascending')

    await userEvent.click(header)
    expect(container.querySelector('.table__sortable-column-indicator')).toHaveAttribute('data-direction', 'descending')
  })

  test('muestra "—" cuando la celda no tiene valor', () => {
    render(<PersonasTable />)

    expect(screen.getByText('—')).toBeInTheDocument()
  })

  test('muestra el estado vacío por defecto y el botón de crear', async () => {
    const onCreate = mock(() => undefined)
    render(<PersonasTable items={[]} onCreate={onCreate} />)

    expect(screen.getByText('No hay datos disponibles.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Nueva persona' }))
    expect(onCreate).toHaveBeenCalledTimes(1)
  })

  test('muestra las acciones de la barra antes del botón de crear', async () => {
    const onImport = mock(() => undefined)
    function Tabla() {
      const table = useDataTable({ localItems: personas })
      return (
        <DataTable
          ariaLabel="Personas"
          columns={columns}
          createAction={{ label: 'Nueva persona', onPress: () => undefined }}
          table={table}
          toolbarActions={[
            { icon: appIcons.action.upload, id: 'import', label: 'Importar', onPress: onImport },
            { id: 'export', isDisabled: true, label: 'Exportar', onPress: () => undefined },
          ]}
        />
      )
    }
    render(<Tabla />)

    const buttons = ['Importar', 'Exportar', 'Nueva persona'].map(name => screen.getByRole('button', { name }))
    expect(buttons[0].compareDocumentPosition(buttons[1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(buttons[1].compareDocumentPosition(buttons[2]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(buttons[1]).toBeDisabled()

    await userEvent.click(buttons[0])
    expect(onImport).toHaveBeenCalledTimes(1)
  })

  test('el menú de columnas oculta columnas, guarda solo lo que difiere y lo restablece', async () => {
    const user = userEvent.setup()
    preferencesActions.setOwner('ana')
    render(<PersonasTable />)

    await user.click(screen.getByRole('button', { name: 'Columnas' }))
    const menu = screen.getByRole('grid', { name: 'Columnas visibles' })
    expect(within(menu).getByRole('checkbox', { name: 'Mostrar Nombre' })).toBeDisabled()
    expect(within(menu).queryByRole('checkbox', { name: 'Mostrar Acciones' })).toBeNull()

    await user.click(within(menu).getByRole('checkbox', { name: 'Mostrar Correo' }))
    expect(screen.queryByRole('columnheader', { name: 'Correo' })).toBeNull()
    expect(getPreferencesSnapshot().preferences.tableColumns?.Personas).toEqual({
      hidden: ['correo'],
      order: ['nombre', 'correo', 'creadoEn', 'status'],
    })

    await user.click(within(menu).getByRole('checkbox', { name: 'Mostrar Correo' }))
    expect(getPreferencesSnapshot().preferences.tableColumns?.Personas).toBeUndefined()
    expect(screen.queryByRole('button', { name: 'Restablecer' })).toBeNull()

    await user.click(within(menu).getByRole('checkbox', { name: 'Mostrar Creado' }))
    await user.click(screen.getByRole('button', { name: 'Restablecer' }))
    expect(screen.getByRole('columnheader', { name: 'Creado' })).toBeInTheDocument()
    expect(getPreferencesSnapshot().preferences.tableColumns?.Personas).toBeUndefined()
  })

  test('en carga continua muestra las filas cargadas en lugar del paginador', () => {
    function PersonasContinuas() {
      const table = useDataTable({ initialRowsPerPage: 1, localItems: personas, pagination: 'infinite' })
      return <DataTable ariaLabel="Personas" columns={columns} table={table} />
    }

    render(<PersonasContinuas />)

    expect(screen.getByText('Ana Quispe')).toBeInTheDocument()
    expect(screen.queryByText('Luis Mamani')).toBeNull()
    expect(screen.getByText('1 de 2 resultados')).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Paginación' })).toBeNull()
  })

  test('muestra el error de carga con un botón para reintentar', async () => {
    const refresh = mock(() => undefined)
    render(
      <DataTable
        ariaLabel="Personas"
        columns={columns}
        table={{
          descriptor: { filterValue: '', page: 1, rowsPerPage: 10 },
          error: { status: 'error', message: 'El servicio no responde.' },
          filterValue: '',
          hasMore: false,
          isLoading: false,
          isLoadingMore: false,
          isRemote: true,
          items: [] as Persona[],
          loadMore: () => undefined,
          page: 1,
          pageEnd: 0,
          pageStart: 0,
          pagination: 'pages',
          refresh,
          selectedKeys: new Set(),
          setFilterValue: () => undefined,
          setPage: () => undefined,
          setSelectedKeys: () => undefined,
          setSortDescriptor: () => undefined,
          totalItems: 0,
          totalPages: 1,
        }}
      />
    )

    expect(screen.getByRole('alert')).toHaveTextContent('El servicio no responde.')
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(refresh).toHaveBeenCalledTimes(1)

    await userEvent.click(screen.getByRole('button', { name: 'Actualizar' }))
    expect(refresh).toHaveBeenCalledTimes(2)
  })
})
