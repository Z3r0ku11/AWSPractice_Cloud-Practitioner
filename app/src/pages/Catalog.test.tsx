import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { clearDataCache } from '../hooks/useData'
import { stubBanks } from '../test/data'
import { makeBank } from '../test/fixtures'

// Catalog shows active counts only; every certification without an active bank is "Banco en preparación".
const realCounts = JSON.parse(
  readFileSync(resolve(__dirname, '../../public/data/catalog-counts.json'), 'utf-8'),
) as { certifications: Record<string, { total: number; banks: { lifecycle: string; language: string; total: number }[] }> }

function renderHome() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <App />
    </MemoryRouter>,
  )
}
function cardFor(name: string) {
  return screen.getByRole('heading', { name }).closest('article')!
}
afterEach(() => {
  clearDataCache()
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('catalog counts', () => {
  it('the committed catalog-counts.json counts only ACTIVE Spanish banks', () => {
    for (const c of Object.values(realCounts.certifications)) {
      const active = c.banks.filter((b) => b.lifecycle === 'ACTIVE')
      expect(c.total).toBe(active.reduce((n, b) => n + b.total, 0))
      for (const b of c.banks) expect(b.language).toBe('es')
    }
  })

  it('with the repo data only certifications without active questions show Banco en preparación and a disabled start', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, status: 200, json: async () => realCounts })),
    )
    renderHome()
    const empty = Object.values(realCounts.certifications).filter((c) => c.total === 0).length
    if (empty > 0) expect(await screen.findAllByText('Banco en preparación')).toHaveLength(empty)
    expect((await screen.findAllByText(/preguntas activas/)).length).toBeGreaterThanOrEqual(4)
    const pmp = cardFor('Project Management Professional')
    if (realCounts.certifications['pmp-2026'].total === 0) {
      expect(within(pmp).getByRole('button', { name: /Practicar/ })).toBeDisabled()
      expect(within(pmp).queryByRole('link', { name: /Practicar/ })).toBeNull()
    }
  })

  it('never adds the questions of an INACTIVE bank to the count', async () => {
    stubBanks(
      { 'clf-c02': makeBank(3) },
      { extraBanks: { 'clf-c02': [{ bankId: 'clf-c02', language: 'en', version: '1.0.0', lifecycle: 'INACTIVE', total: 1438 }] } },
    )
    renderHome()
    const clf = cardFor('AWS Certified Cloud Practitioner')
    expect(await within(clf).findByText('3')).toBeInTheDocument()
    expect(screen.queryByText('1438')).toBeNull()
    expect(screen.queryByText('1441')).toBeNull()
  })

  it('shows Sin datos instead of invented counts when counts fail to load', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) })),
    )
    renderHome()
    expect(await screen.findByRole('alert')).toHaveTextContent(/No se pudieron cargar los conteos/)
    expect(within(cardFor('Project Management Professional')).getAllByText('Sin datos', { selector: 'dd' })[0]).toBeInTheDocument()
    expect(screen.queryByText('Banco en preparación')).toBeNull()
  })
})
