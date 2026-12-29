import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { acceptTerms, fakeCoursesApi, type FakeApi } from './courses-api'

async function open(page: Page, route: string, init: Partial<FakeApi> = {}, signedIn = true) {
  const api = await fakeCoursesApi(page, { promo: true, ...init })
  await page.goto('/')
  if (signedIn) await page.evaluate(() => sessionStorage.setItem('cph:v1:courses:token', 'test-token'))
  await page.goto(route)
  await page.reload()
  return api
}
const box = (page: Page) => page.getByRole('complementary', { name: 'Tu selección' })
const main = (page: Page) => page.getByRole('main')
const pick = (page: Page, name: RegExp) => page.getByRole('checkbox', { name }).check()

test('three courses for the price of two, from the home page to the payment', async ({ page }) => {
  const api = await open(page, '/', {}, false)
  const strip = page.getByRole('complementary', { name: 'Lanzamiento' })
  await expect(strip).toContainText('Lleva 3 cursos y paga 2')
  await expect(strip).toContainText('hasta el 2 de febrero')
  // Amounts need a session, also during the launch.
  await expect(page.getByText('$')).toHaveCount(0)
  await strip.getByRole('link', { name: 'Elegir mis cursos' }).click()
  await pick(page, /examen PMP/)
  await expect(box(page)).toContainText('Con 2 cursos más, uno va sin costo.')
  await pick(page, /Scrum Master/)
  await expect(box(page)).toContainText('Agrega 1 curso más sin costo.')
  await pick(page, /AI Practitioner/)
  await expect(box(page)).toContainText('3 cursos, 1 sin costo.')
  await box(page).getByRole('link', { name: 'Ver valor e inscribirme' }).click()
  await page.getByLabel('Nombre').fill('Persona Ejemplo')
  await page.getByLabel('Correo electrónico').fill('persona@example.com')
  await page.getByRole('button', { name: 'Ingresar' }).click()

  await expect(box(page)).toContainText('$29.970')
  await expect(box(page)).toContainText('1 curso sin costo')
  await expect(box(page)).toContainText('$19.980')
  await acceptTerms(page)
  await box(page).getByRole('button', { name: 'Inscribirme en 3 cursos' }).click()
  await expect(page.getByText('Tu inscripción quedó confirmada. Ya puedes empezar tus cursos.')).toBeVisible()
  expect(api.calls.find((c) => c.path === '/api/checkout')?.body).toEqual({ courseIds: ['pmp-201', 'sm-101', 'aif-101'], clientAmount: 19980, noWithdrawal: { accepted: true, version: '2026-12-28' } })
})

test('two courses are paid together without a struck price, and a changed price is said', async ({ page }) => {
  await open(page, '/#/paquetes?cursos=pmp-201,sm-101', { priceChanges: true })
  await expect(box(page)).toContainText('$19.980')
  await expect(box(page).locator('s')).toHaveCount(0)
  await acceptTerms(page)
  await box(page).getByRole('button', { name: 'Inscribirme en 2 cursos' }).click()
  await expect(page.getByText('El precio cambió. No se cobró nada.')).toBeVisible()
})

test('courses that the person has do not count for the free one', async ({ page }) => {
  await open(page, '/#/paquetes?cursos=capm-101,pmp-201,sm-101', { courses: ['capm-101', 'clf-101', 'aif-101', 'saa-101'] })
  await expect(box(page).getByRole('listitem')).toHaveText(['PMP', 'Scrum Master'])
  await expect(box(page)).toContainText('Agrega 1 curso más sin costo.')
  await expect(box(page)).not.toContainText('1 curso sin costo')
})

test('three for two is not offered to who has fewer than three courses left', async ({ page }) => {
  await open(page, '/#/cursos', { enrolled: true, courses: ['capm-101', 'sm-101', 'clf-101', 'aif-101', 'saa-101', 'ia-n1'] })
  await expect(page.getByRole('complementary', { name: 'Lanzamiento' })).toContainText('Valor de lanzamiento')
  await expect(main(page)).not.toContainText('Lleva 3')
})

test('a product without a decided normal price does not announce one', async ({ page }) => {
  await open(page, '/#/certificaciones/aif-c01')
  const enrol = page.getByRole('complementary', { name: 'Inscripción' })
  await expect(enrol).toContainText('Valor de lanzamiento hasta el 2 de febrero.')
  await expect(enrol).not.toContainText('Desde el')
})

test('a course shows its launch price, its end and the price that follows, never as a struck one', async ({ page }) => {
  await open(page, '/#/cursos/pmp-201')
  const enrol = page.getByRole('complementary', { name: 'Inscripción' })
  await expect(enrol).toContainText('$9.990')
  await expect(enrol).toContainText('Valor de lanzamiento hasta el 2 de febrero. Desde el 3 de febrero: $19.990.')
  await expect(main(page).locator('s')).toHaveCount(0)
  await enrol.getByRole('link', { name: 'Elegir los otros 2' }).click()
  await expect(page.getByRole('checkbox', { name: /examen PMP/ })).toBeChecked()
})

test('practice tests on their own say how many questions they have, not those of the full bank', async ({ page }) => {
  await open(page, '/#/certificaciones/pmp-2026')
  const enrol = page.getByRole('complementary', { name: 'Inscripción' })
  await expect(enrol).toContainText('$4.990')
  await expect(enrol).toContainText('180 preguntas en total, las mismas en la práctica y el simulador')
  await expect(enrol.getByRole('link', { name: 'El curso PMP incluye el banco completo' })).toBeVisible()
  await expect(main(page)).not.toContainText(/900/)
  await page.goto('/#/certificaciones')
  await expect(page.getByRole('article').filter({ hasText: 'PMP' }).first()).toContainText('180 preguntas')
  await expect(main(page)).not.toContainText(/900/)
  // The course keeps the whole bank.
  await page.goto('/#/cursos/pmp-201')
  await expect(main(page)).toContainText('más de 900 preguntas')
})

for (const scheme of ['light', 'dark'] as const) test(`launch: accessibility (axe, ${scheme} theme) and no horizontal scroll on a phone`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: scheme })
  await open(page, '/#/cursos', { courses: ['clf-101'] })
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    for (const route of ['', 'cursos', 'cursos/pmp-201', 'certificaciones/pmp-2026', 'condiciones', 'paquetes', 'paquetes?cursos=pmp-201,sm-101,saa-101']) {
      await page.goto(`/#/${route}`)
      if (route !== 'condiciones') await expect(page.getByText(/\$(9|4)\.990/).first()).toBeVisible()
      else await expect(page.getByRole('heading', { name: 'Condiciones de inscripción' })).toBeVisible()
      await expect(page.getByText(/^(Cargando|Calculando|Consultando)/)).toHaveCount(0)
      expect((await new AxeBuilder({ page }).analyze()).violations, `${width} ${route}`).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${width} ${route}`).toBe(true)
    }
  }
})
