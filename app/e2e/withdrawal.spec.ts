import { expect, test } from '@playwright/test'
import { acceptTerms, fakeCoursesApi } from './courses-api'

for (const [what, route, button] of [
  ['one course', 'cursos/pmp-201', 'Inscribirme en el curso'],
  ['several courses', 'paquetes?cursos=pmp-201,sm-101,ia-n1', 'Inscribirme en 3 cursos'],
  ['practice tests', 'certificaciones/clf-c02', 'Inscribirme en las pruebas'],
]) test(`${what}: nothing is paid until the buyer accepts that there is no right of withdrawal`, async ({ page }) => {
  const api = await fakeCoursesApi(page, { promo: true })
  await page.goto('/')
  await page.evaluate(() => sessionStorage.setItem('cph:v1:courses:token', 'test-token'))
  await page.goto(`/#/${route}`)
  await page.reload()
  const buy = page.getByRole('button', { name: button })
  const accept = page.getByRole('checkbox', { name: /no tiene derecho a retracto/ })
  await expect(accept).not.toBeChecked()
  await buy.click()
  await expect(accept).toBeFocused()
  await expect(accept).toHaveAccessibleDescription('Marca la casilla para continuar.')
  expect(api.calls.some((c) => c.path === '/api/checkout')).toBe(false)

  // The law asks for a warning that is not smaller than the price.
  const box = page.getByRole('complementary').filter({ has: buy })
  const size = (text: string | RegExp) => box.getByText(text, { exact: true }).evaluate((e) => parseFloat(getComputedStyle(e).fontSize))
  expect(await size('Esta compra no tiene derecho a retracto.')).toBeGreaterThanOrEqual(await size(/^\$(9\.990|19\.980|4\.990)$/))

  await acceptTerms(page)
  await expect(page.getByText('Marca la casilla para continuar.')).toHaveCount(0)
  await buy.click()
  await expect.poll(() => api.calls.find((c) => c.path === '/api/checkout')?.body).toMatchObject({ noWithdrawal: { accepted: true, version: '2026-12-28' } })
})

test('the conditions of purchase are in the footer and in the questions of the home page', async ({ page }) => {
  await page.goto('/')
  await page.getByText('¿Puedo arrepentirme y pedir la devolución?').click()
  await page.getByRole('main').getByRole('link', { name: 'condiciones de inscripción' }).click()
  await expect(page.getByRole('heading', { name: 'Sin derecho a retracto' })).toBeVisible()
  await expect(page).toHaveTitle(/Condiciones de inscripción/)
  await expect(page.getByRole('navigation', { name: 'Pie de página' }).getByRole('link', { name: 'Condiciones de inscripción' })).toBeVisible()
})
