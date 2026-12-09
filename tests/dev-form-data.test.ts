import { afterEach, describe, expect, test } from 'bun:test'
import { CalendarDate, CalendarDateTime, Time } from '@internationalized/date'
import { readDevFormData, removeDevFormData, restoreDevFormValues, saveDevFormData } from '../src/shared/lib/dev-form-data'

const form = 'src/features/cursos/components/curso-form.tsx'

describe('datos guardados de un formulario', () => {
  afterEach(() => localStorage.clear())

  test('restaura fechas, horas y valores anidados, y omite los archivos', () => {
    saveDevFormData(form, 'Completo', {
      attachments: [new File(['a'], 'a.pdf')],
      period: { end: new CalendarDate(2026, 11, 10), start: new CalendarDate(2026, 11, 3) },
      photo: new File(['b'], 'b.png'),
      sessionAt: new CalendarDateTime(2026, 11, 3, 9, 30),
      startTime: new Time(8, 15),
      tags: ['a', 'b'],
      title: 'Curso',
    })

    const [entry] = readDevFormData(form)
    const values = entry ? restoreDevFormValues(entry) : {}

    expect(values).toEqual({
      period: { end: new CalendarDate(2026, 11, 10), start: new CalendarDate(2026, 11, 3) },
      sessionAt: new CalendarDateTime(2026, 11, 3, 9, 30),
      startTime: new Time(8, 15),
      tags: ['a', 'b'],
      title: 'Curso',
    })
    expect(values.startTime).toBeInstanceOf(Time)
  })

  test('el mismo nombre reemplaza los datos y los deja primero; cada formulario tiene los suyos', () => {
    saveDevFormData(form, 'Uno', { title: 'A' })
    saveDevFormData(form, 'Dos', { title: 'B' })
    saveDevFormData(form, 'Uno', { title: 'C' })
    saveDevFormData('src/features/otro/components/otro-form.tsx', 'Uno', { title: 'D' })

    expect(readDevFormData(form).map(entry => [entry.name, entry.values.title])).toEqual([
      ['Uno', 'C'],
      ['Dos', 'B'],
    ])
    expect(removeDevFormData(form, 'Uno').map(entry => entry.name)).toEqual(['Dos'])
  })

  test('un valor dañado en el almacenamiento se lee como vacío', () => {
    localStorage.setItem(`dev_form_data_v1:${form}`, '{')
    expect(readDevFormData(form)).toEqual([])
  })
})
