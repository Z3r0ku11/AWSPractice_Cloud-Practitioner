import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { clearDataCache } from '../hooks/useData'
import { formatCount, formatPercent } from '../lib/format'
import { emptyProgress, saveProgress } from '../services/storage'
import { makeBank } from '../test/fixtures'

function stubBank() {
  const questions = makeBank(4)
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ certificationId: 'clf-c02', contentVersion: '1.0.0', count: 4, questions }),
    })),
  )
}

async function renderDashboard() {
  // App loads Dashboard (and recharts) with React.lazy. The first cold import in a
  // worker can exceed findBy's 1 s default, so resolve the module before rendering.
  await import('./Dashboard')
  render(
    <MemoryRouter initialEntries={['/certificaciones/clf-c02']}>
      <App />
    </MemoryRouter>,
  )
  await screen.findByRole('heading', { name: /panel/ })
}

function tile(label: string): string {
  const card = screen.getByText(label, { selector: 'p' }).closest('.card') as HTMLElement
  return within(card).getAllByText(/./)[0].textContent ?? ''
}

describe('dashboard summary (requirement 1)', () => {
  afterEach(() => {
    clearDataCache()
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('shows coverage, performance, correct, incorrect and to-review from stored progress', async () => {
    stubBank()
    const progress = emptyProgress('clf-c02')
    const at = '2026-01-01T10:00:00.000Z'
    progress.stats = {
      // answered once, correct
      q1: { attempts: 1, correct: 1, consecutiveCorrect: 1, lastCorrect: true, lastAnsweredAt: at },
      // answered twice, last attempt wrong
      q2: { attempts: 2, correct: 1, consecutiveCorrect: 0, lastCorrect: false, lastAnsweredAt: at },
    }
    saveProgress(progress)
    await renderDashboard()

    expect(tile('Cobertura')).toBe('50 %') // 2 of 4 questions answered
    expect(tile('Rendimiento')).toBe('67 %') // 2 correct of 3 attempts
    expect(tile('Correctas')).toBe('1')
    expect(tile('Incorrectas')).toBe('1')
    expect(tile('Por repasar')).toBe('1')
  })

  it('shows "Sin datos" in every tile when nothing has been answered', async () => {
    stubBank()
    await renderDashboard()

    for (const label of ['Cobertura', 'Rendimiento', 'Dominadas', 'Correctas', 'Incorrectas', 'Por repasar']) {
      expect(tile(label)).toBe('Sin datos')
    }
  })
})

describe('per-domain bars and weakest-domain recommendations (requirement 3)', () => {
  afterEach(() => {
    clearDataCache()
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('draws a bar per domain with data and recommends the weakest domains first', async () => {
    const questions = makeBank(6, ['D1', 'D2', 'D3']) // q1,q4 D1; q2,q5 D2; q3,q6 D3
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({ certificationId: 'clf-c02', contentVersion: '1.0.0', count: 6, questions }),
      })),
    )
    const at = '2026-01-01T10:00:00.000Z'
    const ok = { attempts: 1, correct: 1, consecutiveCorrect: 1, lastCorrect: true, lastAnsweredAt: at }
    const bad = { attempts: 1, correct: 0, consecutiveCorrect: 0, lastCorrect: false, lastAnsweredAt: at }
    const progress = emptyProgress('clf-c02')
    progress.stats = { q1: ok, q4: ok, q2: bad, q3: ok, q6: bad } // D1 100 %, D2 0 %, D3 50 %
    saveProgress(progress)
    await renderDashboard()

    const chart = screen.getByRole('img')
    expect(chart.getAttribute('aria-label')).toBe(
      'Porcentaje de aciertos por dominio: D1 100 %, D2 0 %, D3 50 %',
    ) // D4 has no data and is not drawn

    const items = within(screen.getByRole('heading', { name: 'Recomendaciones' }).closest('section')!).getAllByRole(
      'listitem',
    )
    expect(items.map((li) => li.textContent)).toEqual([
      'Repasa Security & Compliance: 0 % de aciertos.',
      'Repasa Cloud Technology & Services: 50 % de aciertos.',
      'Repasa Cloud Concepts: 100 % de aciertos.',
    ])
  })
})

describe('"Sin datos" instead of 0 (requirement 2)', () => {
  afterEach(() => {
    clearDataCache()
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('formats null as "Sin datos" and keeps a real 0', () => {
    expect(formatPercent(null)).toBe('Sin datos')
    expect(formatCount(null)).toBe('Sin datos')
    expect(formatPercent(0)).toBe('0 %')
    expect(formatCount(0)).toBe('0')
  })

  it('shows "Sin datos" in domain table, recommendations and history, and never a bare 0 % or 0 tile', async () => {
    stubBank()
    await renderDashboard()

    const table = screen.getByRole('table', { name: 'Métricas por dominio' })
    const rows = within(table).getAllByRole('row').slice(1)
    expect(rows.length).toBeGreaterThan(0)
    for (const row of rows) {
      const cells = within(row).getAllByRole('cell')
      expect(cells[1].textContent).toBe('Sin datos') // Cobertura
      expect(cells[2].textContent).toBe('Sin datos') // Rendimiento
    }
    expect(screen.getByText(/Sin datos: responde preguntas/)).toBeTruthy()
    expect(screen.getByText(/Sin datos: aún no hay respuestas para recomendar/)).toBeTruthy()
    expect(screen.getByText(/Sin datos: todavía no hay sesiones/)).toBeTruthy()
    expect(screen.queryByText('0 %')).toBeNull()
    expect(screen.queryByRole('img')).toBeNull() // no chart without data
  })

  it('shows a real 0 once data exists and every answer is wrong', async () => {
    stubBank()
    const progress = emptyProgress('clf-c02')
    progress.stats = {
      q1: { attempts: 1, correct: 0, consecutiveCorrect: 0, lastCorrect: false, lastAnsweredAt: '2026-01-01T10:00:00.000Z' },
    }
    saveProgress(progress)
    await renderDashboard()

    expect(tile('Rendimiento')).toBe('0 %')
    expect(tile('Correctas')).toBe('0')
    expect(tile('Incorrectas')).toBe('1')
  })
})

describe('Reintentar tras un fallo de carga (DT-05)', () => {
  afterEach(() => {
    clearDataCache()
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('shows the error, retries on click and renders the dashboard after a successful reload', async () => {
    const questions = makeBank(4)
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({}) })
      .mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ certificationId: 'clf-c02', contentVersion: '1.0.0', count: 4, questions }),
      })
    vi.stubGlobal('fetch', fetchMock)
    await import('./Dashboard')
    render(
      <MemoryRouter initialEntries={['/certificaciones/clf-c02']}>
        <App />
      </MemoryRouter>,
    )
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('No se pudo cargar el banco')
    expect(alert).toHaveTextContent('HTTP 503')
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await userEvent.click(within(alert).getByRole('button', { name: 'Reintentar' }))

    await screen.findByRole('heading', { name: /panel/ })
    expect(screen.queryByRole('alert')).toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
