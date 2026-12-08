import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { clearDataCache } from '../hooks/useData'
import { FEATURE_LANGUAGE_SELECTOR } from '../lib/features'
import { emptyProgress, saveProgress } from '../services/storage'
import { scopeOf, stubBanks } from '../test/data'
import { makeBank } from '../test/fixtures'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}
afterEach(() => {
  clearDataCache()
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('no active bank: every activity says "Banco en preparación" and cannot start', () => {
  it.each([
    ['/practica', 'Práctica', 'Comenzar práctica'],
    ['/simulacro', 'Simulacro', 'Comenzar simulacro'],
    ['/flashcards', 'Flashcards', 'Comenzar flashcards'],
  ])('%s', async (path, heading, action) => {
    stubBanks({})
    const user = userEvent.setup()
    renderAt(path)
    expect(await screen.findByText('Banco en preparación')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
    const start = screen.getByRole('button', { name: action })
    expect(start).toBeDisabled()
    expect(start).toHaveAccessibleDescription(/no hay contenido suficiente/)
    await user.click(start)
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
    expect(screen.queryByLabelText(/Número de preguntas/)).toBeNull()
  })

  it('Dashboard of a certification shows Banco en preparación, no metrics and a disabled start', async () => {
    stubBanks({})
    await import('./Dashboard')
    renderAt('/certificaciones/clf-c02')
    expect(await screen.findByText('Banco en preparación')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Practicar' })).toBeDisabled()
    expect(screen.queryByText('Cobertura')).toBeNull()
  })

  it('Mi progreso shows Banco en preparación and offers no export', async () => {
    stubBanks({})
    renderAt('/progreso')
    expect(await screen.findByText('Banco en preparación')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Exportar progreso' })).toBeDisabled()
  })

  it('Quiz route of a certification without an active bank is not found', async () => {
    stubBanks({})
    renderAt('/quiz/clf-c02')
    expect(await screen.findByRole('heading', { name: /no encontrada|404|No se encontró/i })).toBeInTheDocument()
  })

  it('Centro de estudio keeps the study units but disables practice', async () => {
    stubBanks({})
    renderAt('/centro-estudio?cert=clf-c02')
    const buttons = await screen.findAllByRole('button', { name: /Practicar este tema/ })
    expect(buttons.length).toBeGreaterThan(0)
    for (const b of buttons) expect(b).toBeDisabled()
  })
})

describe('language selector is hidden', () => {
  it('the feature flag is off', () => {
    expect(FEATURE_LANGUAGE_SELECTOR).toBe(false)
  })

  it.each(['/practica?cert=clf-c02', '/simulacro?cert=clf-c02', '/flashcards?cert=clf-c02', '/configuracion', '/'])(
    'renders no content-language control on %s',
    async (path) => {
      stubBanks({ 'clf-c02': makeBank(6) })
      renderAt(path)
      await screen.findByRole('heading', { level: 1 })
      await screen.findByRole('main')
      await new Promise((r) => setTimeout(r, 50))
      expect(screen.queryByLabelText('Idioma del contenido')).toBeNull()
      expect(screen.queryByRole('option', { name: /es-419|Español \(Latinoamérica\)|próximamente/i })).toBeNull()
    },
  )

  it('the quiz page shows no selector and never requests an es-419 catalog', async () => {
    const fetchMock = stubBanks({ 'clf-c02': makeBank(2) })
    const user = userEvent.setup()
    renderAt('/practica?cert=clf-c02')
    await user.click(await screen.findByRole('button', { name: /Comenzar/ }))
    await screen.findByText(/Pregunta 1 de/)
    expect(screen.queryByLabelText('Idioma del contenido')).toBeNull()
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes('i18n'))).toBe(false)
  })

  it('keeps a stored language value untouched', async () => {
    localStorage.setItem('cph:v1:global:language', '"es-419"')
    stubBanks({ 'clf-c02': makeBank(2) })
    renderAt('/practica?cert=clf-c02')
    await screen.findByRole('button', { name: /Comenzar/ })
    expect(localStorage.getItem('cph:v1:global:language')).toBe('"es-419"')
  })
})

describe('active bank: dynamic counts and scoped statistics', () => {
  it('the practice page caps the question count at the active bank size', async () => {
    stubBanks({ 'clf-c02': makeBank(6) })
    renderAt('/practica?cert=clf-c02')
    expect(await screen.findByLabelText(/Número de preguntas/)).toHaveAttribute('max', '6')
  })

  it('legacy progress is not part of the dashboard of the new bank (Sin datos)', async () => {
    stubBanks({ 'clf-c02': makeBank(4) })
    // Legacy key: results of a previous inactive bank, same question ids on purpose.
    const legacy = emptyProgress('clf-c02')
    legacy.stats = { q1: { attempts: 5, correct: 5, consecutiveCorrect: 5, lastCorrect: true, lastAnsweredAt: '2026-01-01T10:00:00.000Z' } }
    saveProgress(legacy)
    await import('./Dashboard')
    renderAt('/certificaciones/clf-c02')
    await screen.findByRole('heading', { name: /panel/ })
    const card = screen.getByText('Cobertura', { selector: 'p' }).closest('.card') as HTMLElement
    expect(within(card).getAllByText(/./)[0]).toHaveTextContent('Sin datos')
    expect(screen.getByText(/4 preguntas disponibles/)).toBeInTheDocument()
  })

  it('statistics of the new bank scope are shown', async () => {
    stubBanks({ 'clf-c02': makeBank(4) })
    const p = emptyProgress('clf-c02')
    p.stats = { q1: { attempts: 1, correct: 1, consecutiveCorrect: 1, lastCorrect: true, lastAnsweredAt: '2026-01-01T10:00:00.000Z' } }
    saveProgress(p, undefined, scopeOf('clf-c02'))
    await import('./Dashboard')
    renderAt('/certificaciones/clf-c02')
    await screen.findByRole('heading', { name: /panel/ })
    const card = screen.getByText('Cobertura', { selector: 'p' }).closest('.card') as HTMLElement
    expect(within(card).getAllByText(/./)[0]).toHaveTextContent('25 %')
  })

  it('an INACTIVE bank returned by the data endpoint is rejected', async () => {
    stubBanks({ 'clf-c02': makeBank(3) })
    const original = globalThis.fetch
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        const res = await original(url)
        if (!url.endsWith('clf-c02-es.json')) return res
        const body = await res.json()
        return { ok: true, status: 200, json: async () => ({ ...body, lifecycle: 'INACTIVE' }) }
      }),
    )
    renderAt('/practica?cert=clf-c02')
    expect(await screen.findByRole('alert')).toHaveTextContent(/El banco no está activo/)
  })
})
