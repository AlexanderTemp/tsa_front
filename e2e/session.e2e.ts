import { expect, type Page, type Route, test } from '@playwright/test'

const email = process.env.E2E_EMAIL ?? ''
const password = process.env.E2E_PASSWORD ?? ''
const accessTokenCookieName = process.env.COOKIE_ACCESS_TOKEN || 'adas-3-token'

test.skip(!email || !password, 'Definir E2E_EMAIL y E2E_PASSWORD con un usuario del backend local.')
test.describe.configure({ mode: 'serial' })

async function login(page: Page, secret = password) {
  await page.goto('/auth/login')
  await page.getByLabel('Correo electrónico').fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(secret)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
}

test('inicia sesión y llega al dashboard', async ({ page }) => {
  await login(page)

  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByRole('heading', { name: /^Buen(os|as) / })).toBeVisible()
})

test('rechaza credenciales inválidas', async ({ page }) => {
  await login(page, `${password}-invalida`)

  await expect(page.getByText('Error de autenticación')).toBeVisible()
  await expect(page).toHaveURL(/\/auth\/login/)
})

test('carga los datos de la cuenta con la sesión activa', async ({ page }) => {
  await login(page)
  await expect(page).toHaveURL(/\/dashboard$/)

  await page.goto('/settings/account')

  await expect(page.getByText('Roles', { exact: true })).toBeVisible()
  await expect(page.getByText('Cuenta no disponible')).toHaveCount(0)
})

test('renueva el token de acceso con la cookie de refresco', async ({ context, page }) => {
  const readAccessToken = async () => (await context.cookies()).find(cookie => cookie.name === accessTokenCookieName)?.value

  await login(page)
  await expect(page).toHaveURL(/\/dashboard$/)
  const previousToken = await readAccessToken()
  expect(previousToken).toBeTruthy()

  // `iat` tiene precisión de segundos: sin esta espera el backend firma el mismo token.
  await page.waitForTimeout(1100)

  const status = await page.evaluate(
    async () =>
      (await fetch('/api/auth/refresh-token', { credentials: 'include', headers: { 'content-type': 'application/json' }, method: 'POST' }))
        .status
  )
  expect(status).toBe(200)
  await expect.poll(readAccessToken).not.toBe(previousToken)

  await page.reload()
  await expect(page).toHaveURL(/\/dashboard$/)
})

test('cierra sesión y vuelve a proteger las rutas', async ({ page }) => {
  await login(page)
  await expect(page).toHaveURL(/\/dashboard$/)

  await page.getByRole('button', { name: /menú de usuario/ }).click()
  await page.getByText('Cerrar sesión', { exact: true }).click()
  await expect(page).toHaveURL(/\/auth\/login/)

  await page.goto('/dashboard')
  await expect(page).toHaveURL(/\/auth\/login/)
})

test('propaga el cierre de sesión a otra pestaña sin recargarla', async ({ context, page }) => {
  await login(page)
  await expect(page).toHaveURL(/\/dashboard$/)

  const secondPage = await context.newPage()
  await secondPage.goto('/dashboard')
  await expect(secondPage).toHaveURL(/\/dashboard$/)
  await expect(secondPage.getByRole('heading', { name: /^Buen(os|as) / })).toBeVisible()
  const secondPageTimeOrigin = await secondPage.evaluate(() => performance.timeOrigin)

  await page.getByRole('button', { name: /menú de usuario/ }).click()
  await page.getByText('Cerrar sesión', { exact: true }).click()

  await expect(page).toHaveURL(/\/auth\/login/)
  await expect(secondPage).toHaveURL(/\/auth\/login/)
  expect(await secondPage.evaluate(() => performance.timeOrigin)).toBe(secondPageTimeOrigin)
})

test('recupera la sesión tras un fallo temporal al verificarla', async ({ context, page }) => {
  await login(page)
  await expect(page).toHaveURL(/\/dashboard$/)

  const cookiesBefore = (await context.cookies()).map(({ name, value }) => ({ name, value }))
  const unavailableVerify = (route: Route) => route.fulfill({ status: 503 })
  await page.route('**/api/auth/verify', unavailableVerify)
  await page.reload()

  await expect(page.getByRole('heading', { name: 'No se pudo conectar' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Reintentar', exact: true })).toBeVisible()
  await expect(page).toHaveURL(/\/dashboard$/)
  expect((await context.cookies()).map(({ name, value }) => ({ name, value }))).toEqual(cookiesBefore)

  await page.unroute('**/api/auth/verify', unavailableVerify)
  await page.getByRole('button', { name: 'Reintentar', exact: true }).click()

  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByRole('heading', { name: /^Buen(os|as) / })).toBeVisible()
})
