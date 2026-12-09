import { describe, expect, test } from 'bun:test'
import { toNbaseListQuery } from '@/shared/lib/table-action'

describe('tabla sobre un listado de NBase', () => {
  test('traduce el descriptor de la tabla a la consulta del listado', () => {
    expect(
      toNbaseListQuery({
        fetchData: { group: 'DOCUMENT_TYPE', isActive: true },
        filterValue: '  cédula ',
        page: 3,
        rowsPerPage: 25,
        sortDescriptor: { column: 'name', direction: 'descending' },
      })
    ).toEqual({ group: 'DOCUMENT_TYPE', isActive: true, limit: 25, page: 3, search: 'cédula', sort: '-name' })

    expect(
      toNbaseListQuery({ filterValue: ' ', page: 1, rowsPerPage: 10, sortDescriptor: { column: 'code', direction: 'ascending' } })
    ).toEqual({ limit: 10, page: 1, search: undefined, sort: 'code' })
  })
})
