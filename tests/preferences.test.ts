import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { buildSidebarCategories } from '../src/app/navigation/sidebar-categories'
import type { SidebarResolvedItem } from '../src/app/navigation/sidebar-registry'
import { themeStorageKey } from '../src/shared/config/theme'
import { startPreferencesSync } from '../src/shared/lib/preferences-sync'
import { authActions } from '../src/shared/stores/auth.store'
import { getPreferencesSnapshot, preferencesActions } from '../src/shared/stores/preferences.store'
import { getThemeSnapshot, themeActions } from '../src/shared/stores/theme.store'
import { testUser } from './server/test-auth-data'

const storageKey = (ownerId: string) => `app_preferences_v1:${ownerId}`

beforeEach(() => {
  localStorage.clear()
})

describe('preferences.store', () => {
  test('separa las etiquetas por cuenta', () => {
    preferencesActions.setOwner('ana')
    preferencesActions.setTags('/admin/roles', ['Diario'])

    preferencesActions.setOwner('luis')
    expect(getPreferencesSnapshot().preferences).toEqual({ tags: {} })

    preferencesActions.setOwner('ana')
    expect(getPreferencesSnapshot().preferences).toMatchObject({ tags: { '/admin/roles': ['Diario'] } })
  })

  test('guarda las columnas de cada tabla y descarta un valor guardado inválido', () => {
    preferencesActions.setOwner('ana')
    preferencesActions.setTableColumns('usuarios', { hidden: ['documento'], order: ['estado', 'usuario'] })
    expect(getPreferencesSnapshot().preferences.tableColumns).toEqual({ usuarios: { hidden: ['documento'], order: ['estado', 'usuario'] } })

    preferencesActions.setTableColumns('usuarios', null)
    expect(getPreferencesSnapshot().preferences.tableColumns).toEqual({})

    localStorage.setItem(storageKey('luis'), JSON.stringify({ tableColumns: { usuarios: { hidden: 'documento' } }, tags: {} }))
    preferencesActions.setOwner('luis')
    expect(getPreferencesSnapshot().preferences).toEqual({ tags: {} })
  })

  test('sin sesión no guarda nada', () => {
    preferencesActions.setOwner(null)
    preferencesActions.setTags('/admin/usuarios', ['Diario'])

    expect(getPreferencesSnapshot().preferences.tags).toEqual({})
    expect(localStorage.length).toBe(0)
  })

  test('normaliza las etiquetas: espacios, repetidas sin importar mayúsculas y un máximo por opción', () => {
    preferencesActions.setOwner('ana')
    preferencesActions.setTags('/admin/roles', ['  Cierre   de mes ', 'cierre de mes', 'A', 'B', 'C', 'D', 'E'])
    expect(getPreferencesSnapshot().preferences.tags['/admin/roles']).toEqual(['Cierre de mes', 'A', 'B', 'C', 'D'])

    preferencesActions.setTags('/admin/roles', [])
    expect(getPreferencesSnapshot().preferences.tags).toEqual({})
  })

  test('descarta solo los campos inválidos o desconocidos de lo guardado', () => {
    localStorage.setItem(
      storageKey('ana'),
      JSON.stringify({
        favorites: ['/admin/usuarios'],
        tags: { '/admin/roles': ['Diario'], 'sin-barra': ['X'] },
        theme: { theme: 'inventado', lastTheme: 'x' },
        visualStyle: 'neón',
        sidebarCollapsed: true,
      })
    )
    preferencesActions.setOwner('ana')

    expect(getPreferencesSnapshot().preferences).toEqual({ sidebarCollapsed: true, tags: {} })
  })
})

type BackendPreferences = { data: Record<string, unknown>; updatedAt: string | null }

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(resolvePromise => {
    resolve = resolvePromise
  })
  return { promise, resolve }
}

async function flushMicrotasks() {
  for (let index = 0; index < 8; index++) await Promise.resolve()
}

function mockPreferencesBackend(remote: BackendPreferences = { data: {}, updatedAt: null }) {
  const saved: Record<string, unknown>[] = []
  const calls: string[] = []

  globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
    const action = String(input).split('/').pop() ?? ''
    calls.push(action)
    if (action === 'preferences.save') saved.push(JSON.parse(String(init?.body)).data)
    const data = action === 'preferences.save' ? { data: saved.at(-1), updatedAt: '2026-10-04T00:00:00.000Z' } : remote
    return Promise.resolve(Response.json({ status: 'success', message: 'ok', data }))
  }) as unknown as typeof fetch

  return { calls, saved }
}

const settle = () => new Promise(resolve => setTimeout(resolve, 20))

describe('sincronización con la sesión', () => {
  const originalFetch = globalThis.fetch
  let stopSync: () => void

  afterEach(() => {
    stopSync()
    authActions.setGuest()
    globalThis.fetch = originalFetch
  })

  test('aplica el tema de cada cuenta y una cuenta nueva toma el del navegador', async () => {
    mockPreferencesBackend()
    localStorage.setItem(themeStorageKey, JSON.stringify({ theme: 'emerald-light', lastTheme: 'emerald-light' }))
    localStorage.setItem(storageKey('ana'), JSON.stringify({ theme: { theme: 'teal-dark', lastTheme: 'teal-dark' } }))
    stopSync = startPreferencesSync()

    authActions.setAuthenticated({ ...testUser, id: 'ana' })
    expect(getThemeSnapshot().resolvedTheme).toBe('teal-dark')

    authActions.setAuthenticated({ ...testUser, id: 'luis' })
    await settle()
    expect(getThemeSnapshot().resolvedTheme).toBe('emerald-light')
    expect(getPreferencesSnapshot().preferences.theme).toEqual({ theme: 'emerald-light', lastTheme: 'emerald-light' })
  })

  test('el tema elegido se guarda para la cuenta en sesión', async () => {
    mockPreferencesBackend()
    stopSync = startPreferencesSync()
    authActions.setAuthenticated({ ...testUser, id: 'ana' })
    await settle()

    themeActions.setTheme('navy-dark', false)

    expect(JSON.parse(localStorage.getItem(storageKey('ana')) ?? '{}').theme).toEqual({ theme: 'navy-dark', lastTheme: 'navy-dark' })
  })
})

describe('sincronización con el backend', () => {
  const originalFetch = globalThis.fetch
  let stopSync: () => void

  afterEach(() => {
    stopSync()
    authActions.setGuest()
    globalThis.fetch = originalFetch
  })

  test('al ingresar reemplaza las preferencias del navegador por las del backend', async () => {
    localStorage.setItem(storageKey('ana'), JSON.stringify({ tags: { '/viejo': ['Viejo'] } }))
    const backend = mockPreferencesBackend({
      data: { tags: { '/admin/usuarios': ['Diario'] }, theme: { theme: 'navy-dark', lastTheme: 'navy-dark' }, visualStyle: 'minimal' },
      updatedAt: '2026-10-01T00:00:00.000Z',
    })
    stopSync = startPreferencesSync()

    authActions.setAuthenticated({ ...testUser, id: 'ana' })
    await settle()

    expect(getPreferencesSnapshot().preferences.tags).toEqual({ '/admin/usuarios': ['Diario'] })
    expect(getThemeSnapshot().resolvedTheme).toBe('navy-dark')
    expect(JSON.parse(localStorage.getItem(storageKey('ana')) ?? '{}').tags).toEqual({ '/admin/usuarios': ['Diario'] })
    expect(backend.saved).toEqual([])
  })

  test('conserva y sube una edición local realizada mientras la carga inicial sigue pendiente', async () => {
    const loadStarted = deferred<void>()
    const loadResponse = deferred<Response>()
    const saveStarted = deferred<void>()
    const saved: Record<string, unknown>[] = []
    const ownerId = 'ana-edicion-durante-carga'
    const pendingKey = `app_preferences_pending_v1:${ownerId}`

    globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
      const action = String(input).split('/').pop()
      if (action === 'preferences.load') {
        loadStarted.resolve()
        return loadResponse.promise
      }
      if (action === 'preferences.save') {
        saved.push(JSON.parse(String(init?.body)).data)
        saveStarted.resolve()
        return Promise.resolve(
          Response.json({
            status: 'success',
            message: 'ok',
            data: { data: saved.at(-1), updatedAt: '2026-10-12T00:00:00.000Z' },
          })
        )
      }
      throw new Error(`Unexpected action: ${action}`)
    }) as unknown as typeof fetch

    stopSync = startPreferencesSync()
    authActions.setAuthenticated({ ...testUser, id: ownerId })
    await loadStarted.promise

    preferencesActions.setTags('/reportes', ['Nueva local'])
    expect(getPreferencesSnapshot().preferences.tags).toEqual({ '/reportes': ['Nueva local'] })

    loadResponse.resolve(
      Response.json({
        status: 'success',
        message: 'ok',
        data: {
          data: { tags: { '/reportes': ['Anterior remota'] } },
          updatedAt: '2026-10-01T00:00:00.000Z',
        },
      })
    )
    await saveStarted.promise
    await flushMicrotasks()

    expect(getPreferencesSnapshot().preferences.tags).toEqual({ '/reportes': ['Nueva local'] })
    expect(JSON.parse(localStorage.getItem(storageKey(ownerId)) ?? '{}').tags).toEqual({ '/reportes': ['Nueva local'] })
    expect(saved).toHaveLength(1)
    expect(saved[0].tags).toEqual({ '/reportes': ['Nueva local'] })
    expect(localStorage.getItem(pendingKey)).toBeNull()
  })

  test('ignora una respuesta de carga tardía después de cambiar de cuenta', async () => {
    const firstLoadStarted = deferred<void>()
    const firstLoadResponse = deferred<Response>()
    const secondLoadStarted = deferred<void>()
    const firstOwnerId = 'ana-carga-tardia'
    const secondOwnerId = 'luis-cuenta-actual'
    let loadCount = 0

    globalThis.fetch = mock((input: string | URL | Request) => {
      const action = String(input).split('/').pop()
      if (action !== 'preferences.load') throw new Error(`Unexpected action: ${action}`)
      loadCount++
      if (loadCount === 1) {
        firstLoadStarted.resolve()
        return firstLoadResponse.promise
      }
      secondLoadStarted.resolve()
      return Promise.resolve(
        Response.json({
          status: 'success',
          message: 'ok',
          data: {
            data: {
              tags: { '/cuenta': ['Preferencia actual'] },
              theme: { theme: 'navy-dark', lastTheme: 'navy-dark' },
              visualStyle: 'minimal',
            },
            updatedAt: '2026-10-02T00:00:00.000Z',
          },
        })
      )
    }) as unknown as typeof fetch

    stopSync = startPreferencesSync()
    authActions.setAuthenticated({ ...testUser, id: firstOwnerId })
    await firstLoadStarted.promise

    authActions.setAuthenticated({ ...testUser, id: secondOwnerId })
    await secondLoadStarted.promise
    await flushMicrotasks()
    expect(getPreferencesSnapshot()).toMatchObject({
      ownerId: secondOwnerId,
      preferences: { tags: { '/cuenta': ['Preferencia actual'] } },
    })

    firstLoadResponse.resolve(
      Response.json({
        status: 'success',
        message: 'ok',
        data: { data: { tags: { '/cuenta': ['Preferencia anterior'] } }, updatedAt: '2026-10-01T00:00:00.000Z' },
      })
    )
    await flushMicrotasks()

    expect(getPreferencesSnapshot()).toMatchObject({
      ownerId: secondOwnerId,
      preferences: { tags: { '/cuenta': ['Preferencia actual'] } },
    })
    expect(localStorage.getItem(storageKey(firstOwnerId))).toBeNull()
    expect(JSON.parse(localStorage.getItem(storageKey(secondOwnerId)) ?? '{}').tags).toEqual({
      '/cuenta': ['Preferencia actual'],
    })
  })

  test('descarta una carga pendiente cuando se detiene la sincronización', async () => {
    const loadStarted = deferred<void>()
    const loadResponse = deferred<Response>()
    const ownerId = 'ana-sync-detenida'
    let saveCount = 0

    globalThis.fetch = mock((input: string | URL | Request) => {
      const action = String(input).split('/').pop()
      if (action === 'preferences.load') {
        loadStarted.resolve()
        return loadResponse.promise
      }
      if (action === 'preferences.save') saveCount++
      throw new Error(`Unexpected action: ${action}`)
    }) as unknown as typeof fetch

    stopSync = startPreferencesSync()
    authActions.setAuthenticated({ ...testUser, id: ownerId })
    await loadStarted.promise

    stopSync()
    stopSync = () => {}
    loadResponse.resolve(
      Response.json({
        status: 'success',
        message: 'ok',
        data: { data: { tags: { '/reportes': ['No aplicar'] } }, updatedAt: '2026-10-01T00:00:00.000Z' },
      })
    )
    await flushMicrotasks()

    expect(getPreferencesSnapshot()).toMatchObject({ ownerId, preferences: { tags: {} } })
    expect(localStorage.getItem(storageKey(ownerId))).toBeNull()
    expect(saveCount).toBe(0)
  })

  test('la primera vez sube las preferencias que tiene el navegador', async () => {
    localStorage.setItem(storageKey('ana'), JSON.stringify({ tags: { '/reportes': ['Mensual'] } }))
    const backend = mockPreferencesBackend()
    stopSync = startPreferencesSync()

    authActions.setAuthenticated({ ...testUser, id: 'ana' })
    await settle()

    expect(backend.saved).toHaveLength(1)
    expect(backend.saved[0]).toMatchObject({ tags: { '/reportes': ['Mensual'] } })
  })

  test('un cambio sin confirmar se sube en el próximo ingreso en lugar de bajar el del backend', async () => {
    localStorage.setItem(storageKey('ana'), JSON.stringify({ tags: { '/sin-confirmar': ['Nueva'] } }))
    localStorage.setItem('app_preferences_pending_v1:ana', '1')
    const backend = mockPreferencesBackend({ data: { tags: { '/anterior': ['Vieja'] } }, updatedAt: '2026-10-01T00:00:00.000Z' })
    stopSync = startPreferencesSync()

    authActions.setAuthenticated({ ...testUser, id: 'ana' })
    await settle()

    expect(backend.calls).not.toContain('preferences.load')
    expect(backend.saved[0]).toMatchObject({ tags: { '/sin-confirmar': ['Nueva'] } })
    expect(localStorage.getItem('app_preferences_pending_v1:ana')).toBeNull()
  })

  test('los cambios seguidos se guardan juntos en el backend', async () => {
    const backend = mockPreferencesBackend({ data: {}, updatedAt: '2026-10-01T00:00:00.000Z' })
    stopSync = startPreferencesSync()
    authActions.setAuthenticated({ ...testUser, id: 'ana' })
    await settle()
    backend.saved.length = 0

    preferencesActions.setTags('/admin/usuarios', ['Auditoría'])
    preferencesActions.setTags('/admin/roles', ['Diario'])
    expect(backend.saved).toEqual([])

    await new Promise(resolve => setTimeout(resolve, 1100))
    expect(backend.saved).toHaveLength(1)
    expect(backend.saved[0]).toMatchObject({ tags: { '/admin/roles': ['Diario'], '/admin/usuarios': ['Auditoría'] } })
  })
})

describe('buildSidebarCategories', () => {
  const item = (to: string, label: string, section: string) => ({ id: to, label, matchPaths: [to], section, to }) as SidebarResolvedItem
  const items = [
    item('/admin/usuarios', 'Usuarios', 'Administración'),
    item('/admin/roles', 'Roles', 'Administración'),
    item('/reportes', 'Reportes', 'Reportes'),
  ]

  test('agrega una categoría por etiqueta antes de las secciones, sin quitar las opciones de su sección', () => {
    const categories = buildSidebarCategories(items, {
      tags: { '/admin/roles': ['Diario'], '/admin/usuarios': ['diario', 'Auditoría'], '/ya-no-existe': ['Vieja'] },
    })

    expect(categories.map(category => [category.label, category.items.map(entry => entry.label), category.isPersonal ?? false])).toEqual([
      ['Auditoría', ['Usuarios'], true],
      ['Diario', ['Usuarios', 'Roles'], true],
      ['Administración', ['Usuarios', 'Roles'], false],
      ['Reportes', ['Reportes'], false],
    ])
  })
})
