import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { acceptTerms, fakeCoursesApi, type FakeApi } from './courses-api'

async function open(page: Page, route: string, init: Partial<FakeApi> = {}, signedIn = true) {
  const api = await fakeCoursesApi(page, { bundles: true, ...init })
  await page.goto('/')
  if (signedIn) await page.evaluate(() => sessionStorage.setItem('cph:v1:courses:token', 'test-token'))
  await page.goto(route)
  await page.reload()
  return api
}
const box = (page: Page) => page.getByRole('complementary', { name: 'Tu paquete' })
const plain = async (page: Page) => (await page.getByRole('main').innerText()).replace(/\s+/g, ' ')

test('from the home page to one payment for a package, signing in on the way', async ({ page }) => {
  const api = await open(page, '/', {}, false)
  const packages = page.getByRole('region', { name: 'Lleva más de un curso y paga menos' })
  await expect(packages.getByRole('article')).toHaveCount(3)
  // Amounts need a session; percentages do not.
  await expect(page.getByText('$')).toHaveCount(0)
  await expect(packages).toContainText('10 % de descuento')
  await packages.getByRole('link', { name: /Ver paquete.*Gestión de Proyectos/ }).click()
  await expect(box(page).getByRole('listitem')).toHaveText(['PMP', 'CAPM', 'Scrum Master'])
  await box(page).getByRole('link', { name: 'Ver valor e inscribirme' }).click()
  await page.getByLabel('Nombre').fill('Persona Ejemplo')
  await page.getByLabel('Correo electrónico').fill('persona@example.com')
  await page.getByRole('button', { name: 'Ingresar' }).click()

  await expect(box(page)).toContainText('$44.890')
  await expect(box(page)).toContainText('$49.970')
  await expect(box(page)).toContainText('$5.080')
  await acceptTerms(page)
  await box(page).getByRole('button', { name: 'Inscribirme en 3 cursos' }).click()
  await expect(page.getByText('Tu inscripción quedó confirmada. Ya puedes empezar tus cursos.')).toBeVisible()
  expect(api.calls.find((c) => c.path === '/api/checkout')?.body).toEqual({ courseIds: ['pmp-201', 'capm-101', 'sm-101'], clientAmount: 44890, noWithdrawal: { accepted: true, version: '2026-12-28' } })
  await page.getByRole('link', { name: 'Mis inscripciones' }).click()
  await expect(page.getByText('3 cursos: PMP, CAPM y Scrum Master')).toBeVisible()
  await expect(page.getByText('Por separado $49.970: ahorraste $5.080')).toBeVisible()
})

test('a package of one’s own: the discount grows and the price follows the choice', async ({ page }) => {
  await open(page, '/#/paquetes')
  await expect(box(page)).toContainText('Elige al menos 2 cursos.')
  await page.getByRole('checkbox', { name: /examen CAPM/ }).check()
  await expect(box(page)).toContainText('Agrega 1 curso más para tener 10 % de descuento.')
  await expect(box(page).getByRole('link', { name: 'Inscribirme solo en el curso CAPM' })).toHaveAttribute('href', '#/cursos/capm-101')
  await page.getByRole('checkbox', { name: /examen PMP/ }).check()
  await expect(box(page)).toContainText('$31.390')
  await expect(box(page)).toContainText('Con 2 cursos más, el descuento sube a 12 %.')
  await page.getByRole('checkbox', { name: /Cloud Practitioner/ }).check()
  await expect(box(page)).toContainText('$44.890')
  await page.reload()
  await expect(box(page)).toContainText('$44.890')
  await page.getByRole('button', { name: /Elegir.*AWS/ }).click()
  await expect(page.getByRole('heading', { name: 'Tu paquete', exact: true })).toBeFocused()
  await expect(box(page)).toContainText('$40.390')
})

test('courses that the person has are neither charged nor counted', async ({ page }) => {
  await open(page, '/#/paquetes', { courses: ['capm-101', 'clf-101', 'aif-101'] })
  const route = page.getByRole('article').filter({ hasText: 'Ruta Gestión de Proyectos' })
  await expect(route).toContainText('CAPM (ya lo tienes)')
  await expect(route).toContainText('Pagas solo los 2 cursos que te faltan.')
  await expect(route).toContainText('$31.390')
  await expect(page.getByRole('checkbox', { name: /examen CAPM/ })).toBeDisabled()
  await expect(page.getByRole('link', { name: 'Ver el curso que te falta: Solutions Architect' })).toHaveAttribute('href', '#/cursos/saa-101')
  await route.getByRole('button', { name: /Elegir/ }).click()
  await expect(box(page).getByRole('listitem')).toHaveText(['PMP', 'Scrum Master'])
  // A course that the person has cannot come in through the address either.
  await page.goto('/#/paquetes?cursos=capm-101,saa-101')
  await expect(box(page)).toContainText('Agrega 1 curso más')
})

test('the page of a course offers its package', async ({ page }) => {
  await open(page, '/#/cursos/pmp-201')
  const hint = page.getByRole('region', { name: 'Paquetes con este curso' })
  await expect(hint).toContainText('Llévalo en la Ruta Gestión de Proyectos con CAPM y Scrum Master: $44.890 en total, $5.080 menos que por separado.')
  await hint.getByRole('link', { name: 'combinarlo con otro curso' }).click()
  await expect(page.getByRole('checkbox', { name: /examen PMP/ })).toBeChecked()
  await expect(box(page)).toContainText('Agrega 1 curso más')
})

test('a changed price is shown before paying, and a rejected payment keeps the choice', async ({ page }) => {
  await open(page, '/#/paquetes?cursos=pmp-201,sm-101', { priceChanges: true, payment: 'rejected' })
  const buy = box(page).getByRole('button', { name: 'Inscribirme en 2 cursos' })
  await acceptTerms(page)
  await buy.click()
  await expect(page.getByText('El precio cambió. No se cobró nada.')).toBeVisible()
  await acceptTerms(page)
  await buy.click()
  await expect(page.getByRole('heading', { name: 'El pago fue rechazado' })).toBeVisible()
  await page.getByRole('link', { name: 'Volver al paquete' }).click()
  await expect(box(page)).toContainText('$31.390')
  // A hand-written address does not claim a purchase.
  await page.goto('/#/mi-espacio/cursos?compra=ok')
  await expect(page.getByText('Todavía no tienes cursos.')).toBeVisible()
  await expect(page.getByText('Tu inscripción quedó confirmada')).toHaveCount(0)
})

test('without bundles in the API the site does not mention them', async ({ page }) => {
  await open(page, '/', { bundles: false })
  await expect(page.getByRole('main').getByRole('heading', { name: 'Cursos', exact: true })).toBeVisible()
  await expect(page.getByText('$79.990')).toBeVisible()
  expect(await plain(page)).not.toMatch(/paquete/i)
  await page.goto('/#/cursos/pmp-201')
  await expect(page.getByRole('button', { name: 'Inscribirme en el curso' })).toBeVisible()
  expect(await plain(page)).not.toMatch(/paquete/i)
  await page.goto('/#/paquetes')
  await expect(page.getByText('Los paquetes aún no están disponibles.')).toBeVisible()
})

for (const scheme of ['light', 'dark'] as const) test(`bundles: accessibility (axe, ${scheme} theme) and no horizontal scroll on a phone`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: scheme })
  await open(page, '/#/cursos', { courses: ['clf-101'] })
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    for (const route of ['', 'cursos', 'cursos/pmp-201', 'paquetes', 'paquetes?cursos=pmp-201,sm-101,saa-101']) {
      await page.goto(`/#/${route}`)
      await expect(page.getByText('$19.990').first()).toBeVisible()
      await expect(page.getByText(/^(Cargando|Calculando|Consultando)/)).toHaveCount(0)
      expect((await new AxeBuilder({ page }).analyze()).violations, `${width} ${route}`).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${width} ${route}`).toBe(true)
    }
  }
})
