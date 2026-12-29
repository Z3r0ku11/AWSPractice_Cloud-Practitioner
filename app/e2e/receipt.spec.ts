import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import type { Order } from '../src/courses/types'
import { fakeCoursesApi } from './courses-api'

const order = (n: number, extra: Partial<Order>): Order => ({
  orderId: `o${n}`, buyOrder: `ORDEN-${n}`, productId: 'p', courseId: '', totalClp: 4990, status: 'PAID', createdAt: `2026-12-2${n}T15:00:00Z`, ...extra,
})
const orders = [
  order(1, { courseIds: ['pmp-201', 'sm-101', 'ia-n1'], listClp: 29970, totalClp: 19980 }),
  order(2, { certificationId: 'clf-c02', status: 'REFUNDED' }),
  order(3, { certificationId: 'clf-c02', status: 'FAILED' }),
  order(4, { certificationId: 'clf-c02', status: 'PENDING' }),
]
const open = async (page: Page, route: string) => {
  await fakeCoursesApi(page, { enrolled: true, orders })
  await page.goto('/')
  await page.evaluate(() => sessionStorage.setItem('cph:v1:courses:token', 'test-token'))
  await page.goto(`/#/mi-espacio/${route}`)
  await page.reload()
}

test('a paid purchase has a receipt to read and to download', async ({ page }) => {
  await open(page, 'compras')
  await expect(page.getByRole('link', { name: /^Ver comprobante/ })).toHaveCount(2)
  await expect(page.getByRole('button', { name: /^Descargar/ })).toHaveCount(2)
  await page.getByRole('link', { name: 'Ver comprobante de la orden ORDEN-1' }).click()

  const receipt = page.getByRole('region', { name: 'Comprobante de inscripción' })
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  for (const text of ['Persona Ejemplo', 'Tarjeta terminada en 6623 · Sin cuotas', 'Pago simulado: no se cobró dinero.', 'Este comprobante no es una boleta ni una factura.']) {
    await expect(receipt.getByText(text)).toBeVisible()
  }
  await expect(receipt.getByRole('listitem')).toHaveText([/6\.660/, /6\.660/, /6\.660/, /Total pagado.*19\.980/])

  await expect(receipt.getByText(/Por separado .29\.970: ahorraste .9\.990/)).toBeVisible()

  const download = page.waitForEvent('download')
  await receipt.getByRole('button', { name: /^Descargar/ }).click()
  expect((await download).suggestedFilename()).toBe('comprobante-ORDEN-1.html')

  await page.getByRole('link', { name: 'Volver a mis inscripciones' }).click()
  await expect(page.getByRole('link', { name: /^Ver comprobante/ })).toHaveCount(2)
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
})

test('an address of a receipt that is not there says so', async ({ page }) => {
  await open(page, 'compras?comprobante=o3')
  await expect(page.getByText(/No encontramos ese comprobante en tu cuenta/)).toBeVisible()
  await page.getByRole('link', { name: 'Volver a mis inscripciones' }).click()
  await expect(page.getByText(/ORDEN-3/)).toBeVisible()
})

for (const scheme of ['light', 'dark'] as const) for (const width of [320, 1280]) {
  test(`receipts are accessible and fit at ${width}px, ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await page.setViewportSize({ width, height: 900 })
    for (const route of ['compras', 'compras?comprobante=o1', 'compras?comprobante=o2']) {
      await open(page, route)
      await expect(page.getByText(/ORDEN-|Comprobante de inscripción/).first()).toBeVisible()
      await expect(page.getByRole('status')).toHaveCount(0)
      expect((await new AxeBuilder({ page }).analyze()).violations, route).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route).toBe(true)
    }
  })
}
