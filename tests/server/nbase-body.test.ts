import { describe, expect, test } from 'bun:test'
import { toNbaseBody } from '../../server/utils/nbase-client'
import { withoutNulls } from '../../src/shared/lib/form-record'

describe('cuerpo de un alta o edición en NBase', () => {
  test('envía solo los campos del DTO y omite los vacíos; los clearable vacíos se envían como null', () => {
    const values = { code: 'CI', description: '', group: 'DOCUMENT_TYPE', name: 'Cédula', note: 'x', sortOrder: null }

    expect(toNbaseBody(values, { fields: ['code', 'description', 'group', 'name', 'sortOrder'] })).toEqual({
      code: 'CI',
      group: 'DOCUMENT_TYPE',
      name: 'Cédula',
    })
    expect(toNbaseBody(values, { clearable: ['description'], fields: ['name', 'description', 'sortOrder'] })).toEqual({
      description: null,
      name: 'Cédula',
    })
  })

  test('un registro del backend se carga en el formulario sin sus null', () => {
    expect(withoutNulls({ description: null, name: 'Cédula', sortOrder: 0 })).toEqual({ name: 'Cédula', sortOrder: 0 })
  })
})
