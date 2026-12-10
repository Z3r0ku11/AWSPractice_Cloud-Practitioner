import { expect, test } from '@playwright/test'
import { answerCurrent, counts, startSession } from './helpers'

// Runs only against a deployed STAGE URL (STAGE_URL set). Skipped in the normal local e2e run.
test.skip(!process.env.STAGE_URL, 'STAGE_URL not set')

test.describe('STAGE smoke', () => {
  test('home counters, no console or network errors', async ({ page }) => {
    const problems: string[] = []
    page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`))
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
    page.on('response', (r) => r.status() >= 400 && problems.push(`http ${r.status()}: ${r.url()}`))
    await page.goto('/')
    const card = (name: string) => page.locator('article', { hasText: name })
    await expect(card('AWS Certified Cloud Practitioner').getByText('1438', { exact: true })).toBeVisible()
    await expect(card('AI Practitioner').getByText('409', { exact: true })).toBeVisible()
    await expect(card('Solutions Architect').getByText(String(counts.certifications['saa-c03'].total), { exact: true })).toBeVisible()
    await expect(card('Project Management Professional').getByText(`Muestra limitada (${counts.certifications['pmp-2026'].total})`)).toBeVisible()
    await expect(page.getByText('Sin datos').first()).toBeVisible()
    await expect(page.getByText(/no es material oficial de AWS ni de PMI/)).toBeVisible()
    for (const name of ['Certificaciones', 'Práctica', 'Guía del examen', 'Mi progreso', 'Historial', 'Inicio']) {
      await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name, exact: true }).click()
      await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible()
    }
    expect(problems).toEqual([])
  })

  test('quiz single+multiple, results and LocalStorage keys', async ({ page }) => {
    const total = 40
    await startSession(page, { count: total })
    const seen = new Set<string>()
    for (let i = 0; i < total; i++) {
      seen.add(await answerCurrent(page, { check: true }))
      await expect(page.getByRole('status').filter({ hasText: /Correcto|Incorrecto/ })).toBeVisible()
      if (i < total - 1) await page.getByRole('button', { name: 'Siguiente' }).click()
    }
    expect(seen).toEqual(new Set(['single', 'multiple']))
    await page.getByRole('button', { name: 'Finalizar' }).click()
    await page.getByRole('button', { name: 'Confirmar y finalizar' }).click()
    await expect(page.getByText(/porcentaje de aciertos, no es una puntuación oficial/)).toBeVisible()
    const keys = await page.evaluate(() => Object.keys(localStorage))
    expect(keys.length).toBeGreaterThan(0)
    for (const k of keys) expect(k).toMatch(/^cph:v1:[a-z0-9-]+:[A-Za-z0-9_-]+$/)
    expect(keys.some((k) => k.startsWith('cph:v1:clf-c02:'))).toBe(true)
    console.log('LS_KEYS', JSON.stringify(keys))
  })
})
