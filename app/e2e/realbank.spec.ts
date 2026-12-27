import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { answerCurrent, signInWithPractice } from './helpers'
// Functional checks with the real active banks. The API that sells them is simulated with the files of question-bank/.
interface RealCounts {
  certifications: Record<string, { total: number; banks: { bankId: string; version: string; lifecycle: string; language: string; total: number }[] }>
}
const counts = JSON.parse(readFileSync('public/data/catalog-counts.json', 'utf8')) as RealCounts
const active = Object.entries(counts.certifications).filter(([, c]) => c.total > 0)
const empty = Object.entries(counts.certifications).filter(([, c]) => c.total === 0)
const lifecycle = JSON.parse(readFileSync('../question-bank/governance/lifecycle.json', 'utf8')) as {
  banks: { bankId: string; path: string }[]
}
const bankFile = (bankId: string): unknown =>
  JSON.parse(readFileSync(`../${lifecycle.banks.find((b) => b.bankId === bankId)!.path}`, 'utf8'))
const LEGACY_PREFIXES = ['cloudcertprep', 'aws-ccp-trainer', 'awsPractice', 'original']
for (const [certId, cert] of active) {
  const bank = cert.banks.find((b) => b.lifecycle === 'ACTIVE')!
  const scope = `${bank.bankId}@${bank.version}`
  test.describe(`banco real ${certId}`, () => {
    test('the active bank is Spanish, has no historical question and is not public', async ({ request }) => {
      const data = bankFile(bank.bankId) as { questions: { questionId: string; language: string; options: unknown[]; correctAnswers: string[]; explanation: string | null; sourceReferences: { source: string }[] }[] }
      // The site announces what the API serves, which may hold back questions under review.
      expect(data.questions.length).toBeGreaterThanOrEqual(bank.total)
      for (const q of data.questions) {
        expect(q.language).toBe('es')
        expect(q.correctAnswers.length).toBeGreaterThan(0)
        expect(q.explanation).toBeTruthy()
        expect(q.questionId).toContain('-es-')
        expect(LEGACY_PREFIXES).not.toContain(q.sourceReferences[0].source)
      }
      for (const name of [certId, bank.bankId]) {
        expect((await request.get(`/data/${name}.json`)).headers()['content-type'] ?? '').not.toContain('application/json')
      }
    })

    test('practice quiz shows the correct-answer explanation of a real question', async ({ page }) => {
      await signInWithPractice(page, [certId], () => bankFile(bank.bankId))
      await page.goto(`/#/practica?cert=${certId}`)
      await page.getByLabel(/Número de preguntas/).fill('3')
      await page.getByRole('button', { name: /Comenzar/ }).click()
      await expect(page.getByText(/Pregunta 1 de 3/)).toBeVisible()
      await answerCurrent(page)
      await expect(page.getByText(/Respuestas? correctas?:/).first()).toBeVisible()
      await expect(page.getByText(/Por qué las otras opciones son incorrectas/).first()).toBeVisible()
    })

    test('full mock exam: answer, finish, results and bank-scoped storage', async ({ page }) => {
      await signInWithPractice(page, [certId], () => bankFile(bank.bankId))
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
      await signInWithPractice(page, [certId], () => bankFile(bank.bankId))
      await page.goto(`/#/certificaciones/${certId}`)
      await expect(page.getByRole('definition').first()).toHaveText(cert.total > 500 ? '+900' : String(cert.total))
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
})
