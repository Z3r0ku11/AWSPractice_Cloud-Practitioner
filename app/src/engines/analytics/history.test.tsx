import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { formatCount, formatPercent } from '../../lib/format'
import Historial from '../../pages/Historial'
import { emptyProgress, loadProgress, saveProgress } from '../../services/storage'
import type { SessionSummary } from '../../types/progress'

const session = (id: string, finishedAt: string, correct: number, total: number): SessionSummary => ({
  id, mode: 'practice', selection: 'all', startedAt: finishedAt, finishedAt,
  total, answered: total, correct, percent: total === 0 ? null : (correct / total) * 100,
})

afterEach(() => localStorage.clear())

describe('zero vs no data formatting', () => {
  it('shows null as "Sin datos" and a real 0 as 0', () => {
    expect(formatPercent(null)).toBe('Sin datos')
    expect(formatPercent(0)).toBe('0 %')
    expect(formatCount(null)).toBe('Sin datos')
    expect(formatCount(0)).toBe('0')
  })
})

describe('per-certification history', () => {
  it('keeps history independent per certification', () => {
    saveProgress({ ...emptyProgress('clf-c02'), history: [session('a', '2026-01-15T10:00:00.000Z', 1, 2)] })
    expect(loadProgress('clf-c02').history).toHaveLength(1)
    expect(loadProgress('aif-c01').history).toEqual([])
  })

  it('Historial shows "Sin datos" with no sessions', () => {
    render(<MemoryRouter><Historial /></MemoryRouter>)
    expect(screen.getByText(/Sin datos: todavía no hay sesiones/)).toBeInTheDocument()
  })

  it('Historial lists sessions per certification, newest first, with 0 % kept distinct from Sin datos', () => {
    saveProgress({ ...emptyProgress('clf-c02'), history: [session('a', '2026-01-15T10:00:00.000Z', 0, 2)] })
    saveProgress({
      ...emptyProgress('aif-c01'),
      history: [session('b', '2026-01-16T10:00:00.000Z', 1, 2), session('c', '2026-01-17T10:00:00.000Z', 0, 0)],
    })
    render(<MemoryRouter><Historial /></MemoryRouter>)
    const rows = screen.getAllByRole('row').slice(1)
    expect(rows).toHaveLength(3)
    const cells = rows.map((r) => within(r).getAllByRole('cell').map((c) => c.textContent))
    expect(cells.map((c) => c[1])).toEqual(['AIF-C01', 'AIF-C01', 'CLF-C02'])
    expect(cells[0][5]).toBe('Sin datos') // total 0 => null percent
    expect(cells[1][5]).toBe('50 %')
    expect(cells[2][5]).toBe('0 %')
  })
})
