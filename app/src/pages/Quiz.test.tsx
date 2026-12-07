import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { clearDataCache } from '../hooks/useData'
import { loadProgress, loadSession } from '../services/storage'
import { makeMulti, makeQuestion } from '../test/fixtures'
import type { Question } from '../types/question'

const COUNTS = {
  certifications: {
    'clf-c02': { total: 1713, byDomain: {}, byType: {} },
    'aif-c01': { total: 409, byDomain: {}, byType: {} },
    'saa-c03': { total: 520, byDomain: {}, byType: {} },
    'pmp-2026': { total: 292, byDomain: {}, byType: {} },
  },
}

function stubData(questions: Question[]) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const body = url.endsWith('catalog-counts.json')
        ? COUNTS
        : { certificationId: 'clf-c02', contentVersion: '1.0.0', count: questions.length, questions }
      return { ok: true, status: 200, json: async () => body }
    }),
  )
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

async function startSession(user: ReturnType<typeof userEvent.setup>, mock = false) {
  renderAt('/practica?cert=clf-c02')
  await screen.findByRole('button', { name: /Comenzar/ })
  if (mock) await user.click(screen.getByRole('radio', { name: /Simulacro/ }))
  await user.click(screen.getByRole('button', { name: /Comenzar/ }))
  await screen.findByText(/Pregunta 1 de 1/)
}

describe('catalog', () => {
  beforeEach(() => {
    stubData([])
  })
  afterEach(() => {
    clearDataCache()
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('shows real counts and availability per certification', async () => {
    renderAt('/')
    expect(await screen.findByText('Muestra limitada (292)')).toBeInTheDocument()
    expect(screen.getAllByText('Disponible')).toHaveLength(3)
    expect(screen.queryByText('En preparación: sin banco autorizado')).toBeNull()
    expect(screen.getByText('1713')).toBeInTheDocument()
    expect(screen.getByText('409')).toBeInTheDocument()
    expect(screen.getByText('520')).toBeInTheDocument()
    // PMP now has a limited authorized bank, so it can be practiced.
    const pmp = screen.getByRole('heading', { name: 'Project Management Professional' }).closest('article')!
    expect(within(pmp).getByRole('link', { name: /Practicar/ })).toBeInTheDocument()
  })

  it('shows the not-official footer disclaimer', async () => {
    renderAt('/')
    expect(await screen.findByText(/no es material oficial de AWS ni de PMI/)).toBeInTheDocument()
  })
})

describe('quiz flow', () => {
  afterEach(() => {
    clearDataCache()
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('practice: single answer gives immediate feedback', async () => {
    stubData([makeQuestion('q1', { explanation: 'Because B.' })])
    const user = userEvent.setup()
    await startSession(user)
    await user.click(screen.getByRole('radio', { name: 'Option B' }))
    expect(await screen.findByText('Correcto')).toBeInTheDocument()
    expect(screen.getByText('Because B.')).toBeInTheDocument()
  })

  it('practice: multiple answers need an exact set and an explicit check', async () => {
    stubData([makeMulti('m1')])
    const user = userEvent.setup()
    await startSession(user)
    await user.click(screen.getByRole('checkbox', { name: 'Option A' }))
    expect(screen.queryByText('Correcto')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Comprobar respuesta' }))
    expect(await screen.findByText('Incorrecto')).toBeInTheDocument()
    expect(screen.getByText('Sin explicación disponible.')).toBeInTheDocument()
  })

  it('mock: hides feedback until finish, then shows labeled percent and saves progress', async () => {
    stubData([makeQuestion('q1')])
    const user = userEvent.setup()
    await startSession(user, true)
    await user.click(screen.getByRole('radio', { name: 'Option B' }))
    expect(screen.queryByText('Correcto')).toBeNull()
    expect(screen.queryByText('Correcta')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Finalizar' }))
    await user.click(screen.getByRole('button', { name: 'Confirmar y finalizar' }))
    expect(await screen.findByText(/porcentaje de aciertos, no es una puntuación oficial/)).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Resultado' })).getByText('100 %')).toBeInTheDocument()
    const progress = loadProgress('clf-c02')
    expect(progress.history).toHaveLength(1)
    expect(progress.stats.q1.correct).toBe(1)
  })

  it('unanswered questions are not recorded in the progress stats', async () => {
    stubData([makeQuestion('q1')])
    const user = userEvent.setup()
    await startSession(user)
    await user.click(screen.getByRole('button', { name: 'Finalizar' }))
    await user.click(screen.getByRole('button', { name: 'Confirmar y finalizar' }))
    expect(await screen.findByText(/Sin responder: 1/)).toBeInTheDocument()
    expect(loadProgress('clf-c02').stats).toEqual({})
  })

  it('resumes the saved session after a reload', async () => {
    stubData([makeQuestion('q1')])
    const user = userEvent.setup()
    await startSession(user)
    await user.click(screen.getByRole('radio', { name: 'Option A' }))
    expect(loadSession('clf-c02')?.answers.q1).toEqual(['A'])
    document.body.innerHTML = ''
    clearDataCache()
    renderAt('/quiz/clf-c02')
    await screen.findByText(/Pregunta 1 de 1/)
    expect(screen.getByRole('radio', { name: /Option A/ })).toBeChecked()
  })
})


