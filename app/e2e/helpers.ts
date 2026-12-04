import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'

export const counts = JSON.parse(readFileSync('public/data/catalog-counts.json', 'utf8')) as {
  certifications: Record<string, { total: number }>
}

export async function startSession(page: Page, opts: { mock?: boolean; count?: number; cert?: string } = {}) {
  const { mock = false, count = 5, cert = 'clf-c02' } = opts
  await page.goto(`/#/practica?cert=${cert}`)
  await expect(page.getByRole('heading', { name: 'Práctica' })).toBeVisible()
  if (mock) await page.getByRole('radio', { name: /Simulacro/ }).check()
  await page.getByLabel(/Número de preguntas/).fill(String(count))
  await page.getByRole('button', { name: /Comenzar/ }).click()
  await expect(page.getByText(new RegExp(`Pregunta 1 de ${count}`))).toBeVisible()
}

/** Answers the current question with its first option(s). Multiple-answer questions get two options. */
export async function answerCurrent(page: Page, opts: { check?: boolean } = {}): Promise<'single' | 'multiple'> {
  const boxes = page.getByRole('checkbox')
  if ((await boxes.count()) > 0) {
    await boxes.nth(0).check()
    await boxes.nth(1).check()
    if (opts.check) await page.getByRole('button', { name: 'Comprobar respuesta' }).click()
    return 'multiple'
  }
  await page.getByRole('radio').first().check()
  return 'single'
}
