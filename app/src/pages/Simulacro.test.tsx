import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { getCertification } from '../certifications'
import { startExam } from '../engines/exam'
import { clearDataCache } from '../hooks/useData'
import { emptyExams, loadExams, loadProgress, saveExams } from '../services/storage'
import { scopeOf, stubBanks } from '../test/data'
import { makeQuestion } from '../test/fixtures'
import type { Question } from '../types/question'

const clf = getCertification('clf-c02')!
const officialExam = clf.exam!
const domains = clf.domains.map((d) => d.id)

/** As if the provider did not publish the duration. */
const withoutDuration = () => Object.assign(clf, { exam: { ...officialExam, durationMinutes: null } })

function bank(perDomain: number): Question[] {
  return domains.flatMap((d) =>
    Array.from({ length: perDomain }, (_, i) => makeQuestion(`${d}-${i}`, { domainId: d, explanation: `Explicación ${d}-${i}` })),
  )
}

function stub(questions: Question[]) {
  stubBanks({ 'clf-c02': questions })
}

function renderSim() {
  return render(
    <MemoryRouter initialEntries={['/simulacro?cert=clf-c02']}>
      <App />
    </MemoryRouter>,
  )
}

afterEach(() => {
  Object.assign(clf, { exam: officialExam })
  clearDataCache()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  localStorage.clear()
})

describe('Simulacro setup', () => {
  it('shows the unverified duration and passing score as Sin datos instead of inventing them', async () => {
    withoutDuration()
    stub(bank(30))
    renderSim()
    await screen.findByRole('heading', { name: /Parámetros del examen real de CLF-C02/ })
    const dur = screen.getByText('Duración oficial')
    expect(dur.nextElementSibling).toHaveTextContent('Sin datos')
    expect(screen.getByText('Preguntas', { selector: 'dt' }).nextElementSibling).toHaveTextContent('65')
    expect(screen.getByLabelText(/Duración de práctica en minutos/)).toBeInTheDocument()
    expect(screen.getAllByText(/porcentaje de aciertos, no es una puntuación oficial/).length).toBeGreaterThan(0)
  })

  it('gives the official time in proportion to the number of questions', async () => {
    stub(bank(30))
    const user = userEvent.setup()
    renderSim()
    const count = await screen.findByLabelText('Número de preguntas')
    expect(screen.getByText('Duración oficial').nextElementSibling).toHaveTextContent('90 min')
    expect(screen.getByText(/Tiempo: 90:00/)).toBeInTheDocument()
    await user.clear(count)
    await user.type(count, '13')
    expect(screen.getByText(/Tiempo: 18:00/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Comenzar simulacro/ }))
    expect(await screen.findByRole('timer')).toHaveTextContent(/Tiempo restante 1[78]:\d\d/)
  })

  it('shows "banco insuficiente para simulacro" and blocks the start when a domain cannot be filled', async () => {
    stub(bank(5))
    renderSim()
    expect(await screen.findByRole('alert')).toHaveTextContent(/banco insuficiente para simulacro de 65 preguntas/i)
    expect(screen.getByRole('button', { name: /Comenzar simulacro/ })).toBeDisabled()
  })

  it('starts a partial exam when the bank covers the weighted quotas', async () => {
    stub(bank(30))
    const user = userEvent.setup()
    renderSim()
    const count = await screen.findByLabelText('Número de preguntas')
    await user.clear(count)
    await user.type(count, '10')
    expect(screen.getByText(/Simulacro parcial/)).toBeInTheDocument()
    const table = screen.getByRole('table', { name: 'Preguntas por dominio' })
    const quotas = within(table).getAllByRole('row').slice(1).map((r) => within(r).getAllByRole('cell')[1].textContent)
    expect(quotas.map(Number).reduce((s, n) => s + n, 0)).toBe(10)
    await user.click(screen.getByRole('button', { name: /Comenzar simulacro \(10 preguntas\)/ }))
    expect(await screen.findByText(/Pregunta 1 de 10/)).toBeInTheDocument()
  })
})

describe('Simulacro run', () => {
  async function begin(user: ReturnType<typeof userEvent.setup>, n = 4) {
    stub(bank(30))
    const view = renderSim()
    const count = await screen.findByLabelText('Número de preguntas')
    await user.clear(count)
    await user.type(count, String(n))
    await user.click(screen.getByRole('button', { name: /Comenzar simulacro/ }))
    await screen.findByText(new RegExp(`Pregunta 1 de ${n}`))
    return view
  }

  it('has no feedback while running, shows an elapsed timer when the duration is unknown, and marks for review', async () => {
    withoutDuration()
    const user = userEvent.setup()
    await begin(user)
    expect(screen.getByRole('timer')).toHaveTextContent(/Tiempo transcurrido \d\d:\d\d/)
    expect(screen.queryByText(/Tiempo restante/)).toBeNull()
    await user.click(screen.getAllByRole('radio')[0])
    expect(screen.queryByText('Correcto')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Marcar para revisar' }))
    expect(screen.getByText('Marcadas para revisar: 1.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Ir a la pregunta 1, respondida, marcada para revisar/ })).toBeInTheDocument()
  })

  it('persists the exam: a remount resumes at the same question with the same answer', async () => {
    const user = userEvent.setup()
    const view = await begin(user)
    await user.click(screen.getAllByRole('radio')[1])
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText(/Pregunta 2 de 4/)).toBeInTheDocument()
    expect(localStorage.getItem(`cph:v1:clf-c02:${scopeOf('clf-c02')}:exams`)).not.toBeNull()
    view.unmount()
    clearDataCache()
    renderSim()
    expect(await screen.findByText(/Pregunta 2 de 4/)).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: /1 de 4 respondidas/ })).toBeInTheDocument()
  })

  it('finishes with confirmation, shows results with the percent disclaimer, and records history and progress', async () => {
    const user = userEvent.setup()
    await begin(user)
    await user.click(screen.getAllByRole('radio')[0])
    await user.click(screen.getByRole('button', { name: 'Finalizar simulacro' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent(/Has respondido 1 de 4 preguntas. Quedan 3 sin responder/)
    await user.click(screen.getByRole('button', { name: 'Confirmar y finalizar' }))
    expect(await screen.findByRole('heading', { name: /Resultados del simulacro/ })).toBeInTheDocument()
    expect(screen.getByText(/porcentaje de aciertos, no es una puntuación oficial/, { selector: 'p' })).toBeInTheDocument()
    expect(screen.getByText(/Sin responder: 3/)).toBeInTheDocument()
    const exams = loadExams('clf-c02', undefined, scopeOf('clf-c02'))
    expect(exams.history).toHaveLength(1)
    expect(exams.history[0]).toMatchObject({ total: 4, answered: 1, autoFinished: false, durationSec: 332, durationSource: 'official' })
    expect(loadProgress('clf-c02', undefined, scopeOf('clf-c02')).history).toHaveLength(1)
    expect(Object.keys(loadProgress('clf-c02', undefined, scopeOf('clf-c02')).stats)).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'Nuevo simulacro' }))
    expect(await screen.findByRole('heading', { name: /Historial de simulacros de CLF-C02/ })).toBeInTheDocument()
    expect(screen.getByRole('table', { name: 'Simulacros finalizados' })).toBeInTheDocument()
  })

  it('filters the review by status', async () => {
    const user = userEvent.setup()
    await begin(user)
    await user.click(screen.getByRole('button', { name: 'Finalizar simulacro' }))
    await user.click(screen.getByRole('button', { name: 'Confirmar y finalizar' }))
    await screen.findByRole('heading', { name: /Resultados del simulacro/ })
    await user.selectOptions(screen.getByLabelText('Mostrar'), 'sin-responder')
    expect(screen.getByText('4 preguntas en esta vista.')).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Mostrar'), 'incorrectas')
    expect(screen.getByText('0 preguntas en esta vista.')).toBeInTheDocument()
  })

  it('auto-finishes an exam whose time already ran out, closed at its deadline', async () => {
    const questions = bank(30)
    stub(questions)
    const started = new Date(Date.now() - 3_600_000)
    const session = startExam({
      id: 'old',
      certId: 'clf-c02',
      questions: questions.slice(0, 4),
      seed: 1,
      now: started,
      durationSec: 600,
    })
    saveExams({ ...emptyExams('clf-c02'), active: session, durationSource: 'user' }, undefined, scopeOf('clf-c02'))
    renderSim()
    expect(await screen.findByRole('heading', { name: /Resultados del simulacro/ })).toBeInTheDocument()
    expect(screen.getByText(/se agotó el tiempo/)).toBeInTheDocument()
    expect(screen.getByText(/elegido por ti, no oficial/)).toBeInTheDocument()
    const rec = loadExams('clf-c02', undefined, scopeOf('clf-c02')).history[0]
    expect(rec.autoFinished).toBe(true)
    expect(rec.finishedAt).toBe(new Date(started.getTime() + 600_000).toISOString())
  })

  it('does not record the same finished exam twice on a re-render', async () => {
    const questions = bank(30)
    stub(questions)
    const session = startExam({ id: 'dup', certId: 'clf-c02', questions: questions.slice(0, 4), seed: 1, now: new Date(Date.now() - 900_000), durationSec: 60 })
    saveExams({ ...emptyExams('clf-c02'), active: session, durationSource: 'official' }, undefined, scopeOf('clf-c02'))
    renderSim()
    await screen.findByRole('heading', { name: /Resultados del simulacro/ })
    expect(loadExams('clf-c02', undefined, scopeOf('clf-c02')).history).toHaveLength(1)
    expect(loadProgress('clf-c02', undefined, scopeOf('clf-c02')).history).toHaveLength(1)
  })
})

describe('Simulacro with an official duration (AIF-C01: 65 questions, 90 minutes)', () => {
  it('scales the limit with the number of questions and counts down', async () => {
    const aif = getCertification('aif-c01')!
    const qs = aif.domains.flatMap((d) =>
      Array.from({ length: 30 }, (_, i) => makeQuestion(`${d.id}-${i}`, { certificationId: 'aif-c01', domainId: d.id })),
    )
    stubBanks({ 'aif-c01': qs })
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/simulacro?cert=aif-c01']}>
        <App />
      </MemoryRouter>,
    )
    const count = await screen.findByLabelText('Número de preguntas')
    await user.clear(count)
    await user.type(count, '13') // one fifth of 65 questions: 18 minutes
    expect(screen.getByText(/Tiempo: 18:00 \(duración oficial/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Comenzar simulacro/ }))
    expect(await screen.findByRole('timer')).toHaveTextContent(/Tiempo restante 1[78]:\d\d/)
    expect(loadExams('aif-c01', undefined, scopeOf('aif-c01')).durationSource).toBe('official')
    expect(loadExams('aif-c01', undefined, scopeOf('aif-c01')).active?.timeLimitSec).toBe(1080)
  })
})
