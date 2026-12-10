import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearDataCache } from '../../hooks/useData'
import { formatCount, formatPercent } from '../../lib/format'
import Historial from '../../pages/Historial'
import { emptyProgress, LEGACY_BANK_LABEL, loadProgress, saveProgress } from '../../services/storage'
import { scopeOf, stubBanks } from '../../test/data'
import { makeBank } from '../../test/fixtures'
import type { SessionSummary } from '../../types/progress'

const session = (id: string, finishedAt: string, correct: number, total: number): SessionSummary => ({
  id, mode: 'practice', selection: 'all', startedAt: finishedAt, finishedAt,
  total, answered: total, correct, percent: total === 0 ? null : (correct / total) * 100,
})

afterEach(() => {
  clearDataCache()
  vi.unstubAllGlobals()
  localStorage.clear()
})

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

  it('Historial shows "Sin datos" with no sessions', async () => {
    stubBanks({})
    render(<MemoryRouter><Historial /></MemoryRouter>)
    expect(screen.getByText(/Sin datos: todavía no hay sesiones/)).toBeInTheDocument()
  })

  it('Historial lists legacy sessions per certification, newest first, labelled as the previous inactive bank', async () => {
    stubBanks({})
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
    expect(cells.every((c) => c[2] === LEGACY_BANK_LABEL)).toBe(true)
    expect(cells[0][6]).toBe('Sin datos') // total 0 => null percent
    expect(cells[1][6]).toBe('50 %')
    expect(cells[2][6]).toBe('0 %') // a real 0 stays distinct from Sin datos
  })

  it('lists sessions of the active bank next to the legacy ones, each with its own bank label', async () => {
    stubBanks({ 'clf-c02': makeBank(4) })
    saveProgress({ ...emptyProgress('clf-c02'), history: [session('old', '2026-01-15T10:00:00.000Z', 1, 2)] })
    saveProgress(
      { ...emptyProgress('clf-c02'), history: [session('new', '2026-02-15T10:00:00.000Z', 2, 2)] },
      undefined,
      scopeOf('clf-c02'),
    )
    render(<MemoryRouter><Historial /></MemoryRouter>)
    await screen.findByText(scopeOf('clf-c02'))
    const rows = screen.getAllByRole('row').slice(1)
    const cells = rows.map((r) => within(r).getAllByRole('cell').map((c) => c.textContent))
    expect(cells.map((c) => c[2])).toEqual([scopeOf('clf-c02'), LEGACY_BANK_LABEL])
    expect(cells.map((c) => c[6])).toEqual(['100 %', '50 %'])
  })
})
