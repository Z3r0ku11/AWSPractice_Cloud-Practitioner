import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { answerCurrent, mockBanks, openFromNav, startSession } from './helpers'

test.describe('catalog and navigation', () => {
  test('with no active bank every certification shows Banco en preparación and cannot start', async ({ page }) => {
    // The repo publishes real counts; this test covers the empty state with intercepted ones.
    await mockBanks(page, [])
    await page.goto('/#/certificaciones')
    await expect(page.getByText('Banco en preparación')).toHaveCount(4)
    await expect(page.getByText('0 preguntas', { exact: true })).toHaveCount(4)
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
  test('no language selector is rendered', async ({ page }) => {
    await mockBanks(page, ['clf-c02'])
    for (const route of ['/', '/#/practica', '/#/simulacro', '/#/flashcards', '/#/configuracion']) {
      await page.goto(route)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.getByLabel('Idioma del contenido')).toHaveCount(0)
    }
  })

  test('a visitor sees courses first, and practice is not in the menu nor open', async ({ page }) => {
    const banks: string[] = []
    page.on('request', (r) => r.url().includes('/bank') && banks.push(r.url()))
    await page.goto('/')
    const nav = page.getByRole('navigation', { name: 'Principal' })
    await expect(nav.getByRole('link')).toHaveText(['Cursos', 'Certificaciones', 'Contacto'])
    await expect(page.getByRole('contentinfo').getByRole('link', { name: /Práctica|Simulacro/ })).toHaveCount(0)
    await expect(page.getByText(/no es material oficial de AWS ni de PMI/)).toBeVisible()
    for (const name of ['Cursos', 'Certificaciones', 'Contacto']) {
      await openFromNav(page, name)
      await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible()
      await expect(page).toHaveTitle(`${name} | Certification Practice Hub`)
    }
    for (const route of ['practica', 'simulacro', 'quiz/clf-c02', 'panel/clf-c02', 'flashcards', 'centro-estudio', 'formulas-pmp', 'progreso', 'historial']) {
      await page.goto(`/#/${route}`)
      await expect(page.getByRole('heading', { name: 'Esta sección es para inscritos' }), route).toBeVisible()
    }
    expect(banks).toEqual([])
  })

  test('every navigation link of a member opens its page', async ({ page }) => {
    await mockBanks(page)
    await page.goto('/')
    const items = ['Práctica', 'Simulacro', 'Centro de estudio', 'Flashcards', 'Fórmulas PMP', 'Mi progreso', 'Historial', 'Configuración']
    for (const name of items) {
      await openFromNav(page, name)
      await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible()
      await expect(page).toHaveTitle(`${name} | Certification Practice Hub`)
    }
    await page.getByRole('link', { name: /Practice Hub.*inicio/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'El curso que te prepara para certificarte' })).toBeVisible()
    await page.goto('/#/mi-estudio')
    await expect(page.getByRole('heading', { level: 1, name: 'Centro de estudio' })).toBeVisible()
  })

  test('menu groups close with Escape and outside clicks, and the phone menu shows every section', async ({ page }) => {
    await mockBanks(page)
    await page.goto('/')
    const group = page.getByRole('button', { name: 'Estudiar' })
    const inside = page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Flashcards' })
    await group.click()
    await expect(inside).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(inside).toBeHidden()
    await expect(group).toBeFocused()
    await group.click()
    await page.getByRole('heading', { level: 1 }).click()
    await expect(inside).toBeHidden()

    await page.setViewportSize({ width: 375, height: 800 })
    await page.getByRole('button', { name: 'Menú' }).click()
    await inside.click()
    await expect(page.getByRole('heading', { level: 1, name: 'Flashcards' })).toBeVisible()
    await expect(inside).toBeHidden()
  })

  test('a new page opens at its top, and the skip link keeps the page', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'Escribirnos' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Contacto' })).toBeVisible()
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
    await page.getByRole('link', { name: 'Saltar al contenido' }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('main')).toBeFocused()
    await expect(page.getByRole('heading', { level: 1, name: 'Contacto' })).toBeVisible()
  })

  test('the home shows what each course contains and leads to it', async ({ page }) => {
    await page.goto('/')
    const picker = page.getByRole('region', { name: 'Preparación para el examen PMP' })
    await expect(picker.getByText('180 preguntas')).toBeVisible()
    await picker.getByRole('button', { name: 'Scrum Master' }).click()
    await page.getByRole('link', { name: 'Conocer el curso Scrum Master' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Scrum Master: fundamentos y práctica' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Incluye un simulador de 80 preguntas en 60 minutos' })).toBeVisible()
  })

  test('the free demo has three questions and ends in the course', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Probar 3 preguntas gratis' }).click()
    const demo = page.getByRole('region', { name: 'Prueba 3 preguntas gratis' })
    await expect(demo).toBeFocused()
    await demo.getByRole('button', { name: 'CAPM', exact: true }).click()
    for (const [answer, next] of [[/La construcción es un proyecto/, 'Siguiente pregunta'], [/Se atrasa 2 días/, 'Siguiente pregunta'], [/Un taller/, 'Ver mi resultado']] as const) {
      await demo.getByRole('button', { name: answer }).click()
      await demo.getByRole('button', { name: next }).click()
    }
    await expect(demo.getByRole('status')).toContainText('Acertaste 2 de 3.')
    await demo.getByRole('link', { name: 'Conocer el curso CAPM' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Preparación para el examen CAPM' })).toBeVisible()
  })

  test('dashboard shows "Sin datos" before any answer', async ({ page }) => {
    await mockBanks(page)
    await page.goto('/#/panel/clf-c02')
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
    for (const route of ['/', '/#/certificaciones', '/#/certificaciones/clf-c02', '/#/practica', '/#/panel/clf-c02', '/#/historial']) {
      await page.goto(route)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await noOverflow()
    }
    await startSession(page, { count: 3 })
    await noOverflow()
  })
})

test.describe('accessibility smoke (axe)', () => {
  test('Inicio and the main pages have no detectable violations in either theme', async ({ page }) => {
    await mockBanks(page, ['clf-c02', 'pmp-2026'])
    await page.goto('/')
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme })
      for (const route of ['/', '/#/certificaciones', '/#/certificaciones/pmp-2026', '/#/panel/pmp-2026', '/#/practica', '/#/simulacro', '/#/progreso', '/#/configuracion']) {
        await page.goto(route)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        await expect(page.getByText(/^Cargando/)).toHaveCount(0)
        if (route === '/') await page.getByRole('button', { name: /Escalar el caso/ }).click()
        expect((await new AxeBuilder({ page }).analyze()).violations, `${colorScheme} ${route}`).toEqual([])
      }
    }
  })

  test('Quiz has no detectable violations', async ({ page }) => {
    await startSession(page, { count: 3 })
    await answerCurrent(page, { check: true })
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations).toEqual([])
  })
})

