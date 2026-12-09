import { describe, expect, mock, test } from 'bun:test'
import { act, render, screen } from '@testing-library/react'
import { createFieldSpec } from '@/dev/form-builder/core/field-catalog'
import { type FormSpec, formSpecVersion } from '@/dev/form-builder/core/form-spec'
import { builderActions } from '@/dev/form-builder/state/form-builder.store'

// Los íconos del editor llegan por un módulo virtual del plugin de Vite, que no existe en las pruebas.
mock.module('virtual:form-builder-icons', () => ({ default: { icons: {}, prefix: 'solar' } }))
const { BuilderCanvas } = await import('@/dev/form-builder/ui/builder-canvas')

const half = { ...createFieldSpec('text', 'nombre', []), id: 'nombre', label: 'Nombre', span: { base: 12, md: 6 } }

const spec = {
  action: { access: 'protected', enabled: false, name: 'submit-prueba', permissions: [], roles: [], source: 'example' },
  feature: 'admin',
  items: [half],
  name: 'prueba',
  rules: [],
  submitLabel: 'Guardar',
  title: 'Prueba',
  version: formSpecVersion,
} as FormSpec

describe('BuilderCanvas', () => {
  test('resalta los campos de la regla elegida hasta que se elige un campo', () => {
    const inicio = { ...createFieldSpec('date', 'inicio', []), id: 'inicio', label: 'Inicio', name: 'inicio' }
    const fin = { ...createFieldSpec('date', 'fin', []), id: 'fin', label: 'Fin', name: 'fin' }
    const rule = { id: 'regla', kind: 'compare', left: 'inicio', message: 'El fin no puede ser anterior.', operator: 'lte', right: 'fin' }
    builderActions.load({ ...spec, items: [half, inicio, fin], rules: [rule] } as FormSpec, null)
    render(<BuilderCanvas issuePaths={new Set()} />)

    expect(screen.queryByText('campo')).toBeNull()
    act(() => builderActions.selectRule('regla'))
    expect(screen.getByRole('row', { name: 'Inicio' }).textContent).toContain('campo')
    expect(screen.getByRole('row', { name: 'Fin' }).textContent).toContain('comparado con')
    expect(screen.getByRole('row', { name: 'Nombre' }).textContent).not.toContain('campo')

    act(() => builderActions.select('nombre'))
    expect(screen.queryByText('comparado con')).toBeNull()
  })
})
