import { describe, expect, test } from 'bun:test'
import { formatPersonName, getPersonInitials } from '@/shared/lib/person-name'

describe('formatPersonName', () => {
  test('convierte mayúsculas a formato título respetando tildes', () => {
    expect(formatPersonName('JOSÉ ÁLVARO')).toBe('José Álvaro')
  })

  test('mantiene en minúscula las partículas intermedias', () => {
    expect(formatPersonName('MARÍA DE LA CRUZ')).toBe('María de la Cruz')
    expect(formatPersonName('DEL CARPIO')).toBe('Del Carpio')
  })

  test('devuelve cadena vacía sin valor', () => {
    expect(formatPersonName(null)).toBe('')
  })
})

describe('getPersonInitials', () => {
  test('usa la primera letra del nombre y del apellido', () => {
    expect(getPersonInitials('maría', 'cruz')).toBe('MC')
    expect(getPersonInitials('', '')).toBe('U')
  })
})
