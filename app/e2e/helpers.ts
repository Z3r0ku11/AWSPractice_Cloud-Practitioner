import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'

/** Published counts (active banks only). Kept for stage.spec.ts, which is not part of the local run. */
export const counts = JSON.parse(readFileSync('public/data/catalog-counts.json', 'utf8')) as {
  certifications: Record<string, { total: number }>
}

/** Test-only fixtures intercept banks for deterministic flows. `realbank.spec.ts` exercises the published banks. */
export const BANK_VERSION = '1.0.0'
export const bankIdOf = (certId: string) => `${certId}-es`
export const scopeOf = (certId: string) => `${bankIdOf(certId)}@${BANK_VERSION}`
export const CERTS = ['clf-c02', 'aif-c01', 'saa-c03', 'pmp-2026'] as const
export type CertId = (typeof CERTS)[number]

const DOMAINS: Record<CertId, string[]> = {
  'clf-c02': ['D1', 'D2', 'D3', 'D4'],
  'aif-c01': ['D1', 'D2', 'D3', 'D4', 'D5'],
  'saa-c03': ['D1', 'D2', 'D3', 'D4'],
  'pmp-2026': ['people', 'process', 'business-environment'],
}
const TASKS: Record<string, string[]> = {
  people: ['people-t01', 'people-t02', 'people-t03'],
  process: ['process-t01', 'process-t02'],
  'business-environment': ['business-environment-t01'],
}

interface MockQuestion {
  questionId: string
  certificationId: string
  domainId: string
  taskId: string | null
  enablerIds: string[]
  question: string
  options: { id: string; text: string }[]
  correctAnswers: string[]
  questionType: 'single' | 'multiple'
  explanation: string | null
  difficulty: null
  developmentApproach: 'predictive' | 'adaptive' | 'hybrid' | null
  services: string[]
  sourceReferences: { source: string; originalId: string | null }[]
  license: { spdx: string; holder: string }
  sourceCommit: string
  sourceLastVerified: null
  validationStatus: { structural: 'valid'; technical: 'unverified' }
  publicationStatus: 'authorized'
  language: 'es'
  contentVersion: string
}

/** Synthetic questions for a test only: `perDomain` per domain, every fourth one with multiple answers. */
export function mockQuestions(certId: CertId, perDomain: number): MockQuestion[] {
  const approaches = ['predictive', 'adaptive', 'hybrid'] as const
  return DOMAINS[certId].flatMap((domainId) =>
    Array.from({ length: perDomain }, (_, i) => {
      const multiple = i % 4 === 3
      const tasks = certId === 'pmp-2026' ? TASKS[domainId] : null
      return {
        questionId: `test-${certId}-${domainId}-${i}`,
        certificationId: certId,
        domainId,
        taskId: tasks ? tasks[i % tasks.length] : null,
        enablerIds: [],
        question: `Pregunta de prueba ${domainId}-${i}`,
        options: ['A', 'B', 'C', 'D'].map((id) => ({ id, text: `Opción ${id}` })),
        correctAnswers: multiple ? ['A', 'C'] : ['B'],
        questionType: multiple ? ('multiple' as const) : ('single' as const),
        explanation: null,
        difficulty: null,
        developmentApproach: certId === 'pmp-2026' ? approaches[i % approaches.length] : null,
        services: [],
        sourceReferences: [{ source: 'test', originalId: String(i) }],
        license: { spdx: 'MIT', holder: 'Test' },
        sourceCommit: 'test',
        sourceLastVerified: null,
        validationStatus: { structural: 'valid' as const, technical: 'unverified' as const },
        publicationStatus: 'authorized' as const,
        language: 'es' as const,
        contentVersion: BANK_VERSION,
      }
    }),
  )
}

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }

/** Signs in an account that owns the practice tests of `certs`, with the banks that `bankOf` returns for them. */
export async function signInWithPractice(page: Page, certs: readonly string[], bankOf: (certId: string) => unknown) {
  await page.addInitScript(() => sessionStorage.setItem('cph:v1:courses:token', 'test-token'))
  await page.route('**/api/me/access', (route) =>
    route.fulfill({
      headers: CORS,
      json: { courses: [], practice: certs.map((certificationId) => ({ certificationId, expiresAt: null })) },
    }),
  )
  await page.route('**/api/catalog', (route) => route.fulfill({ headers: CORS, json: { courses: [] } }))
  await page.route('**/api/practice/*/bank', (route) => {
    const certId = new URL(route.request().url()).pathname.split('/').at(-2)!
    const json = certs.includes(certId) ? bankOf(certId) : null
    return json
      ? route.fulfill({ headers: CORS, json })
      : route.fulfill({ status: 404, headers: CORS, json: { error: { code: 'BANK_NOT_FOUND', message: 'No existe' } } })
  })
}

/** Signs in an account that owns every certification; those in `certs` have an ACTIVE bank in memory, the others none. */
export async function mockBanks(page: Page, certs: readonly CertId[] = ['clf-c02'], perDomain = 25) {
  const banks = new Map<string, MockQuestion[]>(certs.map((c) => [c, mockQuestions(c, c === 'pmp-2026' ? 90 : perDomain)]))
  const certifications: Record<string, unknown> = {}
  for (const id of CERTS) {
    const qs = banks.get(id) ?? []
    certifications[id] = {
      total: qs.length,
      byDomain: {},
      byType: {},
      banks: qs.length
        ? [{ bankId: bankIdOf(id), language: 'es', version: BANK_VERSION, lifecycle: 'ACTIVE', total: qs.length }]
        : [],
    }
  }
  await page.route('**/data/catalog-counts.json', (route) => route.fulfill({ json: { certifications } }))
  await signInWithPractice(page, CERTS, (id) => {
    const questions = banks.get(id)
    return (
      questions && {
        certificationId: id,
        contentVersion: BANK_VERSION,
        bankId: bankIdOf(id),
        bankVersion: BANK_VERSION,
        language: 'es',
        lifecycle: 'ACTIVE',
        count: questions.length,
        questions,
      }
    )
  })
  return banks
}

export async function startSession(page: Page, opts: { mock?: boolean; count?: number; cert?: CertId } = {}) {
  const { mock = false, count = 5, cert = 'clf-c02' } = opts
  await mockBanks(page, [cert])
  await page.goto(`/#/practica?cert=${cert}`)
  await expect(page.getByRole('heading', { name: 'Práctica', exact: true })).toBeVisible()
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

/** Follows a link of the main navigation, opening the group that holds it when it is not in view. */
export async function openFromNav(page: Page, name: string) {
  const nav = page.getByRole('navigation', { name: 'Principal' })
  const link = nav.getByRole('link', { name, exact: true })
  for (const group of ['Estudiar', 'Mi avance']) {
    if (await link.isVisible()) break
    await nav.getByRole('button', { name: group }).click()
  }
  await link.click()
}
