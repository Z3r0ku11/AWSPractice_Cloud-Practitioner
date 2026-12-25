import { expect, test } from '@playwright/test'
import { CERTS, counts, openFromNav } from './helpers'

// Runs only against a deployed STAGE URL (STAGE_URL set). Skipped in the normal local e2e run.
test.skip(!process.env.STAGE_URL, 'STAGE_URL not set')

test.describe('STAGE smoke', () => {
  test('home counters, no console or network errors', async ({ page }) => {
    const problems: string[] = []
    page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`))
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
    page.on('response', (r) => r.status() >= 400 && problems.push(`http ${r.status()}: ${r.url()}`))
    await page.goto('/')
    for (const id of CERTS) {
      const card = page.getByRole('article').filter({ has: page.locator(`a[href="#/certificaciones/${id}"]`) })
      await expect(card.getByText(`${counts.certifications[id].total} preguntas`, { exact: true })).toBeVisible()
    }
    await expect(page.getByText(/no es material oficial de AWS ni de PMI/)).toBeVisible()
    for (const name of ['Cursos', 'Certificaciones', 'Contacto']) {
      await openFromNav(page, name)
      await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible()
    }
    expect(problems).toEqual([])
  })

  test('no question bank is public, and practice asks to enrol', async ({ page, request }) => {
    for (const id of CERTS) {
      const type = (await request.get(`/data/${id}-es-1.0.0.json`)).headers()['content-type'] ?? ''
      expect(type, id).not.toContain('application/json')
    }
    await page.goto('/#/practica')
    await expect(page.getByRole('heading', { name: 'Esta sección es para inscritos' })).toBeVisible()
  })
})
