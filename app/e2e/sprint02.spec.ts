import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { answerCurrent, mockBanks, scopeOf, type CertId } from './helpers'

async function startExam(page: Page, cert: CertId, count: number, mock = true) {
  if (mock) await mockBanks(page, [cert])
  await page.goto(`/#/simulacro?cert=${cert}`)
  await expect(page.getByRole('heading', { level: 1, name: 'Simulacro' })).toBeVisible()
  await page.getByLabel('Número de preguntas').fill(String(count))
  await page.getByRole('button', { name: /Comenzar simulacro/ }).click()
  await expect(page.getByText(new RegExp(`Pregunta 1 de ${count}`))).toBeVisible()
}

async function noHorizontalScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

test.describe('simulador de examen', () => {
  test('full flow: weighted exam, mark for review, navigator, finish, results and history', async ({ page }) => {
    await startExam(page, 'clf-c02', 6)
    // CLF-C02 duration is unverified: elapsed timer, no countdown.
    await expect(page.getByRole('timer')).toContainText('Tiempo transcurrido')
    await expect(page.getByRole('status').filter({ hasText: /Correcto|Incorrecto/ })).toHaveCount(0)
    await answerCurrent(page)
    await page.getByRole('button', { name: 'Marcar para revisar' }).click()
    await page.getByRole('button', { name: /Ir a la pregunta 4/ }).click()
    await expect(page.getByText(/Pregunta 4 de 6/)).toBeVisible()
    await answerCurrent(page)
    await page.getByRole('button', { name: 'Finalizar simulacro' }).click()
    await expect(page.getByRole('alertdialog')).toContainText('Has respondido 2 de 6')
    await expect(page.getByRole('alertdialog')).toContainText('1 marcadas para revisar')
    await page.getByRole('button', { name: 'Confirmar y finalizar' }).click()
    await expect(page.getByRole('heading', { name: /Resultados del simulacro/ })).toBeVisible()
    await expect(page.getByText(/porcentaje de aciertos, no es una puntuación oficial/).first()).toBeVisible()
    await expect(page.getByText(/Sin responder: 4/)).toBeVisible()
    await page.getByLabel('Mostrar').selectOption('sin-responder')
    await expect(page.getByText('4 preguntas en esta vista.')).toBeVisible()
    await page.getByRole('button', { name: 'Nuevo simulacro' }).click()
    await expect(page.getByRole('table', { name: 'Simulacros finalizados' })).toBeVisible()
    const keys = await page.evaluate(() => Object.keys(localStorage))
    expect(keys).toContain(`cph:v1:clf-c02:${scopeOf('clf-c02')}:exams`)
    expect(keys).not.toContain('cph:v1:clf-c02:exams') // legacy key is never written
    for (const k of keys) expect(k).toMatch(/^cph:v1:[a-z0-9-]+:([a-z0-9.-]+@[a-z0-9.-]+:)?[A-Za-z0-9_-]+$/)
  })

  test('reload resumes the running exam with its answers', async ({ page }) => {
    await startExam(page, 'clf-c02', 5)
    await answerCurrent(page)
    await page.getByRole('button', { name: 'Siguiente' }).click()
    await page.reload()
    await expect(page.getByText(/Pregunta 2 de 5/)).toBeVisible()
    await expect(page.getByRole('progressbar', { name: /1 de 5 respondidas/ })).toBeVisible()
  })

  test('PMP shows its official duration and counts down', async ({ page }) => {
    await mockBanks(page, ['pmp-2026'])
    await page.goto('/#/simulacro?cert=pmp-2026')
    await expect(page.getByText('240 min')).toBeVisible()
    await expect(page.getByText('Sin datos').first()).toBeVisible() // PMI does not publish a passing score
    await page.getByLabel('Número de preguntas').fill('9')
    await expect(page.getByText(/Tiempo: 12:00 \(duración oficial/)).toBeVisible()
    await page.getByRole('button', { name: /Comenzar simulacro/ }).click()
    await expect(page.getByRole('timer')).toContainText(/Tiempo restante 1[12]:\d\d/)
  })

  test('an oversized exam shows "banco insuficiente para simulacro" and cannot start', async ({ page }) => {
    await mockBanks(page, ['saa-c03'])
    await page.goto('/#/simulacro?cert=saa-c03')
    await page.getByLabel('Número de preguntas').fill('5000')
    await expect(page.getByRole('alert')).toContainText(/banco insuficiente para simulacro/i)
    await expect(page.getByRole('button', { name: /Comenzar simulacro/ })).toBeDisabled()
  })
})

test.describe('fórmulas PMP', () => {
  test('shows the solution and accepts the computed answer', async ({ page }) => {
    await mockBanks(page)
    await page.goto('/#/formulas-pmp')
    await expect(page.getByRole('heading', { level: 1, name: 'Fórmulas PMP' })).toBeVisible()
    await page.getByRole('button', { name: 'Ver solución' }).click()
    const text = (await page.getByText(/^Respuesta: /).textContent()) ?? ''
    const value = /Respuesta: \$?(-?[\d,.]+)/.exec(text)?.[1]
    expect(value).toBeTruthy()
    await page.getByLabel(/Tu respuesta/).fill(value as string)
    await page.getByRole('button', { name: 'Comprobar' }).click()
    await expect(page.getByRole('status')).toContainText('Correcto.')
    await page.getByLabel('Fórmula', { exact: true }).selectOption('RUTA_CRITICA')
    await expect(page.getByRole('table', { name: 'Actividades de la red' })).toBeVisible()
  })
})

test.describe('flashcards', () => {
  test('marks a card as learned, filters by it and keeps it after a reload', async ({ page }) => {
    await mockBanks(page, ['pmp-2026'])
    await page.goto('/#/flashcards?cert=pmp-2026')
    await expect(page.getByText(new RegExp(`Tarjeta 1 de 270`))).toBeVisible()
    await page.getByRole('button', { name: 'Mostrar respuesta' }).click()
    await expect(page.getByText('Respuesta correcta:')).toBeVisible()
    await page.getByRole('button', { name: 'Marcar como aprendida' }).click()
    await page.getByLabel('Estado').selectOption('aprendidas')
    await expect(page.getByText(/Tarjeta 1 de 1\b/)).toBeVisible()
    await page.reload()
    await page.getByLabel('Estado').selectOption('aprendidas')
    await expect(page.getByText(/Tarjeta 1 de 1\b/)).toBeVisible()
    expect(await page.evaluate(() => Object.keys(localStorage))).toContain(`cph:v1:pmp-2026:${scopeOf('pmp-2026')}:flashcards`)
  })
})

test.describe('centro de estudio', () => {
  test('launches the related quiz for a PMP task', async ({ page }) => {
    await mockBanks(page, ['pmp-2026'])
    await page.goto('/#/centro-estudio?cert=pmp-2026')
    const unit = page.getByRole('article', { name: 'Gestionar conflictos' })
    await expect(unit.getByText('Contenido propio')).toBeVisible()
    await expect(unit.getByText(/Revisado el/)).toBeVisible()
    await unit.getByRole('link', { name: /Practicar este tema/ }).click()
    await expect(page.getByLabel('Selección de preguntas')).toHaveValue('competency')
    await expect(page.getByLabel('Competencia')).toHaveValue('people-t02')
    await page.getByLabel(/Número de preguntas/).fill('3')
    await page.getByRole('button', { name: /Comenzar/ }).click()
    await expect(page.getByText(/Pregunta 1 de 3/)).toBeVisible()
  })
})

test.describe('panel de PMP', () => {
  test('shows ECO coverage, approach performance and simulator availability', async ({ page }) => {
    await mockBanks(page, ['pmp-2026'])
    await page.goto('/#/panel/pmp-2026')
    await expect(page.getByRole('heading', { name: 'Cobertura de la matriz ECO' })).toBeVisible()
    await expect(page.getByText(/Tareas con preguntas en el banco: \d+ de 26/)).toBeVisible()
    await expect(page.getByText(/Facilitadores con preguntas en el banco: \d+ de 138/)).toBeVisible()
    await expect(page.getByText(/Tareas practicadas por ti: Sin datos/)).toBeVisible()
    await expect(page.getByRole('table', { name: 'Rendimiento por enfoque de desarrollo' })).toBeVisible()
    await expect(page.getByText(/Disponible: simulacro de 180 preguntas/)).toBeVisible()
    await expect(page.getByText('0 %', { exact: true })).toHaveCount(0)
  })
})

test.describe('datos de v0.2.0 en LocalStorage', () => {
  test('old results still load, are labelled as the previous bank and never enter the new statistics', async ({ page }) => {
    await mockBanks(page, ['clf-c02'])
    const a = 'test-clf-c02-D1-0'
    const legacy = {
      'cph:v1:clf-c02:progress': {
        version: 1,
        certId: 'clf-c02',
        stats: {
          [a]: { attempts: 2, correct: 2, consecutiveCorrect: 2, lastCorrect: true, lastAnsweredAt: '2026-12-01T10:15:00.000Z' },
        },
        history: [
          { id: 'old1', mode: 'mock', selection: 'all', startedAt: '2026-12-01T10:10:00.000Z', finishedAt: '2026-12-01T10:20:00.000Z', total: 10, answered: 10, correct: 7, percent: 70 },
        ],
      },
      'cph:v1:clf-c02:favorites': [a],
    }
    await page.addInitScript((data) => {
      if (localStorage.getItem('cph:v1:clf-c02:progress') === null) {
        for (const [k, v] of Object.entries(data)) localStorage.setItem(k, JSON.stringify(v))
      }
    }, legacy)
    // The new bank dashboard does not count the legacy answers, even for the same question id.
    await page.goto('/#/panel/clf-c02')
    await expect(page.getByRole('heading', { name: 'Resumen' })).toBeVisible()
    await expect(page.getByText('Correctas', { exact: true }).locator('xpath=preceding-sibling::p')).toHaveText('Sin datos')
    await expect(page.getByText(/Último simulacro: Sin datos/)).toBeVisible()
    // Legacy results appear only in Historial, labelled as the previous (inactive) bank.
    await page.goto('/#/historial')
    await expect(page.getByRole('cell', { name: 'Simulacro' })).toBeVisible()
    await expect(page.getByRole('cell', { name: '70 %' })).toBeVisible()
    await expect(page.getByRole('cell', { name: 'Banco anterior (inactivo)' })).toBeVisible()
    // Legacy favorites are not applied to the new bank.
    await page.goto('/#/flashcards?cert=clf-c02')
    await page.getByLabel('Estado').selectOption('favoritas')
    await expect(page.getByText(/No hay tarjetas con este filtro/)).toBeVisible()
    // The legacy keys are kept as they were.
    const stored = await page.evaluate(() => localStorage.getItem('cph:v1:clf-c02:progress'))
    expect(JSON.parse(stored as string).history).toHaveLength(1)
  })
})
test.describe('responsive y accesibilidad de las vistas nuevas', () => {
  const routes = ['/#/simulacro', '/#/centro-estudio', '/#/flashcards', '/#/formulas-pmp', '/#/panel/pmp-2026']

  test('375px viewport has no horizontal scroll', async ({ page }) => {
    await mockBanks(page, ['clf-c02', 'pmp-2026'])
    await page.setViewportSize({ width: 375, height: 800 })
    for (const route of routes) {
      await page.goto(route)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 15000 })
      await noHorizontalScroll(page)
    }
    await startExam(page, 'clf-c02', 40, false)
    await noHorizontalScroll(page)
  })

  for (const scheme of ['light', 'dark'] as const) {
    test(`axe finds no violations in the new views (${scheme})`, async ({ page }) => {
      await mockBanks(page, ['clf-c02', 'pmp-2026'])
      await page.emulateMedia({ colorScheme: scheme })
      for (const route of routes) {
        await page.goto(route)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 15000 })
        await expect(page.locator('main')).not.toContainText('Cargando')
        const results = await new AxeBuilder({ page }).analyze()
        expect(results.violations, route).toEqual([])
      }
      await startExam(page, 'clf-c02', 6, false)
      await answerCurrent(page)
      await page.getByRole('button', { name: 'Marcar para revisar' }).click()
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      await page.getByRole('button', { name: 'Finalizar simulacro' }).click()
      await page.getByRole('button', { name: 'Confirmar y finalizar' }).click()
      await expect(page.getByRole('heading', { name: /Resultados del simulacro/ })).toBeVisible()
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    })
  }
})

test.describe('sonda de red PMP (DT-06)', () => {
  test('the PMP dashboard requests only the PMP bank data and gets it', async ({ page }) => {
    await mockBanks(page, ['pmp-2026'])
    const requests: string[] = []
    const failures: string[] = []
    page.on('request', (r) => {
      const { pathname } = new URL(r.url())
      if (pathname.includes('/data/')) requests.push(pathname.split('/data/')[1])
      if (pathname.includes('/api/practice/')) requests.push(pathname)
    })
    page.on('response', (r) => r.status() >= 400 && failures.push(`http ${r.status()}: ${r.url()}`))
    await page.goto('/#/panel/pmp-2026')
    await expect(page.getByRole('heading', { name: 'Cobertura de la matriz ECO' })).toBeVisible()
    expect([...new Set(requests)].sort()).toEqual(['/api/practice/pmp-2026/bank', 'catalog-counts.json'])
    expect(failures).toEqual([])
  })
})
