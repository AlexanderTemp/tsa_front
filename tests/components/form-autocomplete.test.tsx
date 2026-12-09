import { describe, expect, test } from 'bun:test'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { z } from 'zod'
import { AppForm } from '@/shared/ui/form/app-form'
import { FormAutocomplete } from '@/shared/ui/form/form-autocomplete'

const schema = z.object({ temas: z.array(z.string()) })
type Values = z.infer<typeof schema>

const options = [
  { id: 'red', label: 'Redes', description: 'RED' },
  { id: 'datos', label: 'Datos' },
  { id: 'ui', label: 'Interfaces' },
]

function TemasForm({ isDisabled = false, showChips }: { isDisabled?: boolean; showChips: boolean }) {
  return (
    <AppForm<Values> defaultValues={{ temas: ['red', 'ui'] }} schema={schema} submitAction={async () => ({ status: 'success', data: {} })}>
      {({ form }) => (
        <>
          <FormAutocomplete<Values>
            autocompleteProps={{ isDisabled }}
            label="Temas"
            name="temas"
            options={options}
            selectionMode="multiple"
            showChips={showChips}
          />
          <output data-testid="valores">{JSON.stringify(form.watch('temas'))}</output>
        </>
      )}
    </AppForm>
  )
}

const valueSlot = (container: HTMLElement) => container.querySelector('[data-slot="autocomplete-value"]')
const chipLabels = () => screen.queryAllByRole('row').map(row => row.textContent)

describe('FormAutocomplete con showChips', () => {
  test('muestra las opciones elegidas como chips debajo del campo y el campo indica cuántas son', () => {
    const { container } = render(<TemasForm showChips />)

    expect(valueSlot(container)?.textContent).toBe('2 opciones elegidas')
    expect(screen.getByRole('grid', { name: 'Temas: opciones elegidas' })).toBeTruthy()
    expect(chipLabels()).toEqual(['Redes', 'Interfaces'])
  })

  test('cada chip tiene un botón para quitar la opción', async () => {
    const user = userEvent.setup()
    const { container } = render(<TemasForm showChips />)

    await user.click(screen.getByRole('button', { name: 'Quitar Redes' }))

    await waitFor(() => expect(screen.getByTestId('valores').textContent).toBe('["ui"]'))
    expect(chipLabels()).toEqual(['Interfaces'])
    expect(valueSlot(container)?.textContent).toBe('1 opción elegida')
  })

  test('con el campo deshabilitado, los chips no se pueden quitar', () => {
    render(<TemasForm isDisabled showChips />)
    expect(screen.queryByRole('button', { name: /^Quitar/ })).toBeNull()
  })

  test('sin la opción, muestra las elegidas como texto dentro del campo', () => {
    const { container } = render(<TemasForm showChips={false} />)
    expect(screen.queryByRole('grid')).toBeNull()
    expect(valueSlot(container)?.textContent).toContain('Redes')
    expect(valueSlot(container)?.textContent).toContain('Interfaces')
    expect(valueSlot(container)?.textContent).not.toContain('RED')
  })
})
