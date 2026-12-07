import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { clearDataCache } from '../hooks/useData'

// Requirement 4: catalog shows real question counts and availability.
const realCounts = JSON.parse(
  readFileSync(resolve(__dirname, '../../public/data/catalog-counts.json'), 'utf-8'),
) as { certifications: Record<string, { total: number }> }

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

describe('catalog counts (requirement 4)', () => {
  it('renders the totals from the real catalog-counts.json and marks empty certs as Sin datos', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, status: 200, json: async () => realCounts })),
    )
    renderHome()
    expect(await screen.findByText(String(realCounts.certifications['clf-c02'].total))).toBeInTheDocument()
    expect(screen.getByText(String(realCounts.certifications['aif-c01'].total))).toBeInTheDocument()
    const pmp = cardFor('Project Management Professional')
    expect(within(pmp).getAllByText('Sin datos', { selector: 'dd' })[0]).toBeInTheDocument()
    expect(within(pmp).getByText(`Muestra limitada (${realCounts.certifications['pmp-2026'].total})`)).toBeInTheDocument()
    expect(within(pmp).queryByText('En preparación: sin banco autorizado')).toBeNull()
    expect(within(pmp).getByRole('link', { name: /Practicar/ })).toBeInTheDocument()
  })

  it('shows Sin datos instead of invented counts when counts fail to load', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) })),
    )
    renderHome()
    expect(await screen.findByRole('alert')).toHaveTextContent(/No se pudieron cargar los conteos/)
    expect(within(cardFor('Project Management Professional')).getAllByText('Sin datos', { selector: 'dd' })[0]).toBeInTheDocument()
    expect(screen.queryByText('1713')).toBeNull()
  })
})

