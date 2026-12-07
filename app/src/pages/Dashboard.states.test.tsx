import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { getCertification } from '../certifications'
import { computeEcoCoverage } from '../engines/analytics'
import { clearDataCache } from '../hooks/useData'
import { parseBank } from '../services/bankService'
import { emptyExams, emptyProgress, saveExams, saveProgress } from '../services/storage'
import { makeQuestion } from '../test/fixtures'
import type { Question } from '../types/question'

const pmpBank = parseBank(
  JSON.parse(readFileSync(resolve(__dirname, '../../public/data/pmp-2026.json'), 'utf-8')),
  'pmp-2026',
)

function stubBank(certId: string, questions: Question[], ok = true) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok,
      status: ok ? 200 : 500,
      json: async () => ({ certificationId: certId, contentVersion: '1.0.0', count: questions.length, questions }),
    })),
  )
}

async function open(certId: string) {
  await import('./Dashboard')
  render(
    <MemoryRouter initialEntries={[`/certificaciones/${certId}`]}>
      <App />
    </MemoryRouter>,
  )
}

const clfBank = (perDomain: number) =>
  getCertification('clf-c02')!.domains.flatMap((d) =>
    Array.from({ length: perDomain }, (_, i) => makeQuestion(`${d.id}-${i}`, { domainId: d.id })),
  )

const main = () => screen.getByRole('main')

afterEach(() => {
  clearDataCache()
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('dashboard states', () => {
  it('empty bank: says the bank is empty instead of showing metrics', async () => {
    stubBank('clf-c02', [])
    await open('clf-c02')
    expect(await screen.findByText(/Banco vacío: el banco de CLF-C02 no tiene preguntas autorizadas/)).toBeInTheDocument()
    expect(screen.queryByText('Cobertura')).toBeNull()
    expect(screen.queryByText('0 %')).toBeNull()
  })

  it('load error: shows the failure with a retry button', async () => {
    stubBank('clf-c02', [], false)
    await open('clf-c02')
    expect(await screen.findByRole('alert')).toHaveTextContent(/No se pudo cargar el banco de CLF-C02/)
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })

  it('insufficient bank: reports "banco insuficiente para simulacro" and offers a partial exam', async () => {
    stubBank('clf-c02', clfBank(2))
    await open('clf-c02')
    await screen.findByRole('heading', { name: 'Simulacro' })
    expect(screen.getByText(/Banco insuficiente para simulacro de 65 preguntas/)).toBeInTheDocument()
    expect(within(main()).getByRole('link', { name: 'Configurar simulacro' })).toHaveAttribute('href', '/simulacro?cert=clf-c02')
  })

  it('available: the full exam can start', async () => {
    stubBank('clf-c02', clfBank(30))
    await open('clf-c02')
    expect(await screen.findByText(/Disponible: simulacro de 65 preguntas/)).toBeInTheDocument()
    const m = within(main())
    expect(m.getByRole('link', { name: 'Iniciar simulacro' })).toBeInTheDocument()
    expect(m.getByRole('link', { name: 'Centro de estudio' })).toHaveAttribute('href', '/centro-estudio?cert=clf-c02')
    expect(m.getByRole('link', { name: 'Flashcards' })).toHaveAttribute('href', '/flashcards?cert=clf-c02')
    expect(m.queryByRole('link', { name: 'Fórmulas PMP' })).toBeNull()
  })

  it('Sin datos: no exam and no answers show Sin datos, and the last exam shows its percent once it exists', async () => {
    stubBank('clf-c02', clfBank(30))
    await open('clf-c02')
    expect(await screen.findByText(/Último simulacro: Sin datos/)).toBeInTheDocument()
  })

  it('shows the last exam percent with the disclaimer', async () => {
    saveExams({
      ...emptyExams('clf-c02'),
      history: [
        {
          id: 'e1',
          startedAt: '2026-12-01T10:00:00.000Z',
          finishedAt: '2026-12-01T11:00:00.000Z',
          durationSec: null,
          durationSource: null,
          autoFinished: false,
          total: 4,
          answered: 3,
          correct: 3,
          percent: 75,
          byDomain: [],
        },
      ],
    })
    stubBank('clf-c02', clfBank(30))
    await open('clf-c02')
    expect(await screen.findByText(/Último simulacro: 75 % \(porcentaje de aciertos, no es una puntuación oficial\)/)).toBeInTheDocument()
  })

  it('keeps the footer disclaimer', async () => {
    stubBank('clf-c02', clfBank(30))
    await open('clf-c02')
    await screen.findByRole('heading', { name: /panel/ })
    expect(screen.getByText(/no es material oficial de AWS ni de PMI/)).toBeInTheDocument()
  })

  it('loads v0.2.0 progress data and shows its metrics', async () => {
    const progress = emptyProgress('clf-c02')
    progress.stats = {
      'D1-0': { attempts: 2, correct: 1, consecutiveCorrect: 1, lastCorrect: true, lastAnsweredAt: '2026-12-01T10:15:00.000Z' },
    }
    saveProgress(progress)
    stubBank('clf-c02', clfBank(30))
    await open('clf-c02')
    await screen.findByRole('heading', { name: /panel/ })
    const card = screen.getByText('Rendimiento', { selector: 'p' }).closest('.card') as HTMLElement
    expect(within(card).getAllByText(/./)[0]).toHaveTextContent('50 %')
  })
})

describe('PMP dashboard with the published bank', () => {
  it('shows approach performance and ECO coverage with Sin datos before any answer', async () => {
    const pmp = getCertification('pmp-2026')!
    stubBank('pmp-2026', pmpBank.questions)
    await open('pmp-2026')
    await screen.findByRole('heading', { name: 'Cobertura de la matriz ECO' })
    const coverage = computeEcoCoverage(pmpBank.questions, {}, pmp.ecoTasks!)
    expect(
      screen.getByText(new RegExp(`Tareas con preguntas en el banco: ${coverage.tasks.withQuestions} de 26`)),
    ).toBeInTheDocument()
    expect(
      screen.getByText(new RegExp(`Facilitadores con preguntas en el banco: ${coverage.enablers.withQuestions} de 138`)),
    ).toBeInTheDocument()
    expect(screen.getByText(/Tareas practicadas por ti: Sin datos/)).toBeInTheDocument()
    expect(screen.getByText(/Sin datos: responde preguntas para detectar tareas débiles/)).toBeInTheDocument()
    const approach = screen.getByRole('table', { name: 'Rendimiento por enfoque de desarrollo' })
    expect(within(approach).getAllByRole('row')).toHaveLength(4) // header + 3 approaches
    expect(within(approach).getByRole('rowheader', { name: 'Predictivo' })).toBeInTheDocument()
    const tasks = screen.getByRole('table', { name: 'Cobertura y rendimiento por tarea ECO' })
    expect(within(tasks).getAllByRole('row')).toHaveLength(27)
    expect(within(main()).getByRole('link', { name: 'Fórmulas PMP' })).toHaveAttribute('href', '/formulas-pmp')
    expect(screen.getByText(/Disponible: simulacro de 180 preguntas/)).toBeInTheDocument()
  })

  it('counts practiced tasks and flags weak ones after answers', async () => {
    const pmp = getCertification('pmp-2026')!
    const first = pmpBank.questions.find((q) => q.taskId === 'people-t01')!
    const progress = emptyProgress('pmp-2026')
    progress.stats = {
      [first.questionId]: { attempts: 3, correct: 0, consecutiveCorrect: 0, lastCorrect: false, lastAnsweredAt: '2026-12-01T10:00:00.000Z' },
    }
    saveProgress(progress)
    stubBank('pmp-2026', pmpBank.questions)
    await open('pmp-2026')
    await screen.findByRole('heading', { name: 'Cobertura de la matriz ECO' })
    expect(screen.getByText(/Tareas practicadas por ti: 1 de 26/)).toBeInTheDocument()
    const title = pmp.ecoTasks!.find((t) => t.id === 'people-t01')!.title
    expect(screen.getByText(new RegExp(`Refuerza «${title}»: 0 % de aciertos`))).toBeInTheDocument()
  })
})
