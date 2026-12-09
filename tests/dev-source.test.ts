import { describe, expect, test } from 'bun:test'
import { sourceFromLoader, sourceFromStack } from '../src/shared/lib/dev-source'

describe('sourceFromStack', () => {
  test('devuelve el primer archivo del proyecto fuera de los componentes base', () => {
    const chrome = [
      'Error',
      '    at DataTable (http://localhost:7310/src/shared/ui/data-table.tsx?t=1712:150:20)',
      '    at UsersTable (http://localhost:7310/src/features/admin/components/users-table.tsx?t=1712:99:5)',
      '    at UsersPage (http://localhost:7310/src/features/admin/pages/users-page.tsx:12:3)',
    ].join('\n')
    const firefox =
      'defineFeatureModal@http://localhost:7310/src/app/modal/feature-modal.tsx:35:57\n@http://localhost:7310/src/features/settings/modals/navigation-tags.modal.tsx:14:28'

    expect(sourceFromStack(chrome)).toBe('src/features/admin/components/users-table.tsx')
    expect(sourceFromStack(firefox)).toBe('src/features/settings/modals/navigation-tags.modal.tsx')
  })

  test('sin archivos del proyecto no devuelve nada', () => {
    expect(sourceFromStack('    at App (http://localhost:7310/src/app/App.tsx:3:1)')).toBeUndefined()
    expect(sourceFromStack(null)).toBeUndefined()
  })
})

describe('sourceFromLoader', () => {
  test('lee la ruta del import dinámico que Vite reescribe', () => {
    expect(sourceFromLoader(() => import('/src/features/profile/pages/profile-page.tsx' as string))).toBe(
      'src/features/profile/pages/profile-page.tsx'
    )
  })
})
