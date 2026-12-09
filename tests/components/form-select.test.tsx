import { describe, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { z } from 'zod'
import { AppForm } from '@/shared/ui/form/app-form'
import { FormSelect } from '@/shared/ui/form/form-select'

const schema = z.object({ genero: z.string().nullable() })
type Values = z.infer<typeof schema>

describe('FormSelect', () => {
  test('sin valor muestra la opción vacía aunque selectProps traiga placeholder sin definir', () => {
    const { container } = render(
      <AppForm<Values> defaultValues={{ genero: null }} schema={schema} submitAction={async () => ({ status: 'success', data: {} })}>
        {() => (
          <FormSelect<Values>
            emptyOption="Sin especificar"
            label="Género"
            name="genero"
            options={[{ id: 'f', label: 'Femenino' }]}
            selectProps={{ placeholder: undefined }}
          />
        )}
      </AppForm>
    )

    expect(container.querySelector('[data-slot="select-value"]')?.textContent).toBe('Sin especificar')
  })
})
