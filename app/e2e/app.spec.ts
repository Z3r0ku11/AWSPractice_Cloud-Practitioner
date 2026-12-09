import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { answerCurrent, mockBanks, startSession } from './helpers'

test.describe('catalog and navigation', () => {
  test('with no active bank every certification shows Banco en preparación and cannot start', async ({ page }) => {
    // The repo now publishes a real CLF-C02 bank; this test covers the empty state with intercepted counts.
    await mockBanks(page, [])
    await page.goto('/')
    await expect(page.getByText('Banco en preparación')).toHaveCount(4)
    await expect(page.getByText('0 preguntas activas')).toHaveCount(4)
    await expect(page.getByText('Disponible')).toHaveCount(0)
    await expect(page.getByRole('link', { name: /Practicar/ })).toHaveCount(0)
    for (const b of await page.getByRole('button', { name: /Practicar/ }).all()) await expect(b).toBeDisabled()
    await expect(page.getByText(/no es material oficial de AWS ni de PMI/)).toBeVisible()
    for (const [route, action] of [
      ['/#/practica', 'Comenzar práctica'],
      ['/#/simulacro', 'Comenzar simulacro'],
      ['/#/flashcards', 'Comenzar flashcards'],
    ]) {
      await page.goto(route)
      await expect(page.getByText('Banco en preparación').first()).toBeVisible()
      await expect(page.getByRole('button', { name: action })).toBeDisabled()
    }
  })
  test('an active bank shows its own count and enables Practicar; the others stay in preparation', async ({ page }) => {
    await mockBanks(page, ['clf-c02'], 25)
    await page.goto('/')
    const clf = page.locator('article', { hasText: 'AWS Certified Cloud Practitioner' })
    await expect(clf.getByText('Disponible')).toBeVisible()
    await expect(clf.getByText('100', { exact: true })).toBeVisible()
    await expect(clf.getByRole('link', { name: /Practicar/ })).toBeVisible()
    await expect(page.getByText('Banco en preparación')).toHaveCount(3)
  })
  test('no language selector is rendered', async ({ page }) => {
    await mockBanks(page, ['clf-c02'])
    for (const route of ['/', '/#/practica', '/#/simulacro', '/#/flashcards', '/#/configuracion']) {
      await page.goto(route)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.getByLabel('Idioma del contenido')).toHaveCount(0)
    }
  })

  test('every navigation link opens its page', async ({ page }) => {
    await page.goto('/')
    const items = [
      'Certificaciones',
      'Práctica',
      'Simulacro',
      'Centro de estudio',
      'Flashcards',
      'Fórmulas PMP',
      'Guía del examen',
      'Mi progreso',
      'Historial',
      'Configuración',
      'Inicio',
    ]
    for (const name of items) {
      await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name, exact: true }).click()
      await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible()
    }
    await page.goto('/#/guia-examen')
    await expect(page.getByText('Próximamente')).toBeVisible()
    await page.goto('/#/mi-estudio')
    await expect(page.getByRole('heading', { level: 1, name: 'Centro de estudio' })).toBeVisible()
  })

  test('dashboard shows "Sin datos" before any answer', async ({ page }) => {
    await mockBanks(page)
    await page.goto('/#/certificaciones/clf-c02')
    await expect(page.getByRole('heading', { name: 'Resumen' })).toBeVisible()
    await expect(page.getByText('Sin datos').first()).toBeVisible()
    await expect(page.getByText('0 %', { exact: true })).toHaveCount(0)
  })
})

test.describe('quiz', () => {
  test('practice: single and multiple answers give immediate feedback', async ({ page }) => {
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
    await expect(page.getByText(/Has respondido 40 de 40/)).toBeVisible()
    await page.getByRole('button', { name: 'Confirmar y finalizar' }).click()
    await expect(page.getByText(/porcentaje de aciertos, no es una puntuación oficial/)).toBeVisible()
  })

  test('mock: answers stay hidden until the session is finished', async ({ page }) => {
    await startSession(page, { mock: true, count: 3 })
    await answerCurrent(page)
    await expect(page.getByRole('status')).toHaveCount(0)
    await expect(page.getByText('Correcta', { exact: true })).toHaveCount(0)
    // CLF-C02 duration is unverified (null), so no countdown: the elapsed timer is shown instead.
    await expect(page.getByText(/Tiempo \d/)).toBeVisible()
    await expect(page.getByText(/Tiempo restante/)).toHaveCount(0)
    await page.getByRole('button', { name: 'Finalizar' }).click()
    await page.getByRole('button', { name: 'Confirmar y finalizar' }).click()
    await expect(page.getByRole('heading', { name: /Resultados/ })).toBeVisible()
    await expect(page.getByText(/Sin responder: 2/)).toBeVisible()
  })

  test('reload resumes the saved session', async ({ page }) => {
    await startSession(page, { count: 5 })
    await answerCurrent(page)
    await page.getByRole('button', { name: 'Siguiente' }).click()
    await expect(page.getByText(/Pregunta 2 de 5/)).toBeVisible()
    await page.reload()
    await expect(page.getByText(/Pregunta 2 de 5/)).toBeVisible()
    await expect(page.getByRole('progressbar', { name: /1 de 5 respondidas/ })).toBeVisible()
  })

  test('marks for review and toggles favorites', async ({ page }) => {
    await startSession(page, { count: 3 })
    await page.getByRole('button', { name: 'Marcar para revisar' }).click()
    await expect(page.getByText('Marcadas para revisar: 1.')).toBeVisible()
    await page.getByRole('button', { name: 'Añadir a favoritas' }).click()
    await expect(page.getByRole('button', { name: 'Quitar de favoritas' })).toBeVisible()
  })
})

test.describe('progress export and import', () => {
  test('exports progress, then imports it into a clean browser', async ({ page }, testInfo) => {
    await startSession(page, { mock: true, count: 3 })
    for (let i = 0; i < 3; i++) {
      await answerCurrent(page)
      if (i < 2) await page.getByRole('button', { name: 'Siguiente' }).click()
    }
    await page.getByRole('button', { name: 'Finalizar' }).click()
    await page.getByRole('button', { name: 'Confirmar y finalizar' }).click()
    await expect(page.getByRole('heading', { name: /Resultados/ })).toBeVisible()

    await page.goto('/#/progreso')
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Exportar progreso' }).click()
    const download = await downloadPromise
    const file = testInfo.outputPath('progreso.json')
    await download.saveAs(file)

    await page.evaluate(() => localStorage.clear())
    await page.reload()
    await expect(page.getByText('Preguntas respondidas: Sin datos')).toBeVisible()

    await page.locator('#import').setInputFiles(file)
    await expect(page.getByText('Progreso importado correctamente.')).toBeVisible()
    await expect(page.getByText('Preguntas respondidas: 3')).toBeVisible()
  })

  test('rejects an invalid import file and writes nothing', async ({ page }) => {
    await mockBanks(page)
    await page.goto('/#/progreso')
    await page.locator('#import').setInputFiles({
      name: 'malo.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{"app":"otra-cosa"}'),
    })
    await expect(page.getByText(/No se importó nada/)).toBeVisible()
    await expect(page.getByText('Preguntas respondidas: Sin datos')).toBeVisible()
  })
})

test.describe('layout and theme', () => {
  test('dark mode toggle applies and persists', async ({ page }) => {
    await page.goto('/')
    await page.emulateMedia({ colorScheme: 'light' })
    await page.getByRole('button', { name: 'Cambiar a modo oscuro' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await page.getByRole('button', { name: 'Cambiar a modo claro' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  })

  test('375px viewport has no horizontal scroll', async ({ page }) => {
    await mockBanks(page)
    await page.setViewportSize({ width: 375, height: 800 })
    const noOverflow = async () =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    for (const route of ['/', '/#/certificaciones', '/#/practica', '/#/certificaciones/clf-c02', '/#/historial']) {
      await page.goto(route)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await noOverflow()
    }
    await startSession(page, { count: 3 })
    await noOverflow()
  })
})

test.describe('accessibility smoke (axe)', () => {
  test('Inicio has no detectable violations', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText('Banco en preparación').first()).toBeVisible()
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations).toEqual([])
  })

  test('Quiz has no detectable violations', async ({ page }) => {
    await startSession(page, { count: 3 })
    await answerCurrent(page, { check: true })
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations).toEqual([])
  })
})

