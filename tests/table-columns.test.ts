import { describe, expect, test } from 'bun:test'
import { moveColumns, resolveTableColumns } from '../src/shared/lib/table-columns'

describe('resolveTableColumns', () => {
  const ids = ['nombre', 'correo', 'rol', 'estado']

  test('sin preferencia respeta el orden de la tabla y muestra todo', () => {
    expect(resolveTableColumns(ids, undefined, new Set(['nombre']))).toEqual({ order: ids, hidden: new Set() })
  })

  test('aplica lo guardado, descarta columnas que ya no existen y agrega al final las nuevas', () => {
    const result = resolveTableColumns(ids, { order: ['estado', 'eliminada', 'nombre'], hidden: ['correo', 'eliminada'] }, new Set())

    expect(result.order).toEqual(['estado', 'nombre', 'correo', 'rol'])
    expect([...result.hidden]).toEqual(['correo'])
  })

  test('la columna que nombra la fila no se oculta aunque esté guardada como oculta', () => {
    expect([...resolveTableColumns(ids, { order: [], hidden: ['nombre', 'rol'] }, new Set(['nombre'])).hidden]).toEqual(['rol'])
  })
})

describe('moveColumns', () => {
  const order = ['nombre', 'correo', 'rol', 'estado']

  test('mueve una columna antes o después de otra', () => {
    expect(moveColumns(order, ['estado'], 'nombre', 'before')).toEqual(['estado', 'nombre', 'correo', 'rol'])
    expect(moveColumns(order, ['nombre'], 'rol', 'after')).toEqual(['correo', 'rol', 'nombre', 'estado'])
  })

  test('no cambia nada si el destino es una de las columnas movidas', () => {
    expect(moveColumns(order, ['rol'], 'rol', 'before')).toEqual(order)
  })
})
