import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { answerCurrent } from './helpers'
// Functional checks against the real published banks: no route interception, data comes from public/data.
interface RealCounts {
  certifications: Record<string, { total: number; banks: { bankId: string; version: string; lifecycle: string; language: string; total: number }[] }>
}
const counts = JSON.parse(readFileSync('public/data/catalog-counts.json', 'utf8')) as RealCounts
const active = Object.entries(counts.certifications).filter(([, c]) => c.total > 0)
const empty = Object.entries(counts.certifications).filter(([, c]) => c.total === 0)
const LEGACY_PREFIXES = ['cloudcertprep', 'aws-ccp-trainer', 'awsPractice', 'original']
for (const [certId, cert] of active) {
  const bank = cert.banks.find((b) => b.lifecycle === 'ACTIVE')!
  const scope = `${bank.bankId}@${bank.version}`
  test.describe(`banco real ${certId}`, () => {
    test('the published bank is Spanish, active and has no historical question', async ({ request }) => {
      const res = await request.get(`/data/${bank.bankId}.json`)
      expect(res.ok()).toBe(true)
      const data = (await res.json()) as { questions: { questionId: string; language: string; options: unknown[]; correctAnswers: string[]; explanation: string | null; sourceReferences: { source: string }[] }[] }
      expect(data.questions).toHaveLength(bank.total)
      for (const q of data.questions) {
        expect(q.language).toBe('es')
        expect(q.correctAnswers.length).toBeGreaterThan(0)
        expect(q.explanation).toBeTruthy()
        expect(q.questionId).toContain('-es-')
        expect(LEGACY_PREFIXES).not.toContain(q.sourceReferences[0].source)
      }
      expect((await request.get(`/data/${certId}.json`)).headers()['content-type'] ?? '').not.toContain('application/json')
    })

    test('practice quiz shows the correct-answer explanation of a real question', async ({ page }) => {
      await page.goto(`/#/practica?cert=${certId}`)
      await page.getByLabel(/Número de preguntas/).fill('3')
      await page.getByRole('button', { name: /Comenzar/ }).click()
      await expect(page.getByText(/Pregunta 1 de 3/)).toBeVisible()
      await answerCurrent(page)
      await expect(page.getByText(/Respuestas? correctas?:/).first()).toBeVisible()
      await expect(page.getByText(/Por qué las otras opciones son incorrectas/).first()).toBeVisible()
    })

    test('full mock exam: answer, finish, results and bank-scoped storage', async ({ page }) => {
      await page.goto(`/#/simulacro?cert=${certId}`)
      await page.getByLabel('Número de preguntas').fill('6')
      await page.getByRole('button', { name: /Comenzar simulacro/ }).click()
      await expect(page.getByText(/Pregunta 1 de 6/)).toBeVisible()
      await answerCurrent(page)
      await page.getByRole('button', { name: /Ir a la pregunta 2/ }).click()
      await answerCurrent(page)
      await page.getByRole('button', { name: 'Finalizar simulacro' }).click()
      await expect(page.getByRole('alertdialog')).toContainText('Has respondido 2 de 6')
      await page.getByRole('button', { name: 'Confirmar y finalizar' }).click()
      await expect(page.getByRole('heading', { name: /Resultados del simulacro/ })).toBeVisible()
      await expect(page.getByText(/porcentaje de aciertos, no es una puntuación oficial/).first()).toBeVisible()
      const keys = await page.evaluate(() => Object.keys(localStorage))
      expect(keys).toContain(`cph:v1:${certId}:${scope}:exams`)
      expect(keys).not.toContain(`cph:v1:${certId}:exams`)
    })

    test('domain exam, flashcards and the catalog use the real active count', async ({ page }) => {
      await page.goto('/#/certificaciones')
      await expect(page.getByRole('article').filter({ hasText: certId.toUpperCase().replace('PMP-2026', 'PMP 2026') }).getByRole('definition').first()).toHaveText(String(cert.total))
      await page.goto(`/#/flashcards?cert=${certId}`)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.getByText('Banco en preparación')).toHaveCount(0)
      await page.goto(`/#/quiz/${certId}`)
      await expect(page.getByText('Banco en preparación')).toHaveCount(0)
    })
  })
}
test('certifications without an active bank still say Banco en preparación', async ({ page }) => {
  test.skip(empty.length === 0, 'every certification has an active bank')
  await page.goto('/#/certificaciones')
  await expect(page.getByText('Banco en preparación')).toHaveCount(empty.length)
  const disabled = page.getByRole('button', { name: /^Practicar / })
  await expect(disabled).toHaveCount(empty.length)
  for (let i = 0; i < empty.length; i++) await expect(disabled.nth(i)).toBeDisabled()
})