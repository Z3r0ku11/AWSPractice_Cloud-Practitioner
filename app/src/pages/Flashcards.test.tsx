import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { clearDataCache } from '../hooks/useData'
import { loadFavorites, loadFlashcards } from '../services/storage'
import { scopeOf, stubBanks } from '../test/data'
import { makeQuestion } from '../test/fixtures'

const questions = [
  makeQuestion('a1', { domainId: 'D1', taskId: 'people-t01', explanation: 'Porque sí A1' }),
  makeQuestion('a2', { domainId: 'D1', taskId: 'people-t02' }),
  makeQuestion('b1', { domainId: 'D2', taskId: 'people-t01' }),
  makeQuestion('b2', { domainId: 'D2', taskId: null }),
]

function renderCards() {
  stubBanks({ 'clf-c02': questions })
  return render(
    <MemoryRouter initialEntries={['/flashcards?cert=clf-c02']}>
      <App />
    </MemoryRouter>,
  )
}

afterEach(() => {
  clearDataCache()
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('Flashcards', () => {
  it('shows a card, hides the answer until revealed and then shows answer and explanation', async () => {
    const user = userEvent.setup()
    renderCards()
    expect(await screen.findByText(/Tarjeta 1 de 4/)).toBeInTheDocument()
    expect(screen.queryByText(/Respuesta correcta/)).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Mostrar respuesta' }))
    expect(screen.getByRole('status')).toHaveTextContent('Respuesta correcta: Option B')
    expect(screen.getByRole('status')).toHaveTextContent('Porque sí A1')
  })

  it('navigates and hides the answer again on the next card', async () => {
    const user = userEvent.setup()
    renderCards()
    await screen.findByText(/Tarjeta 1 de 4/)
    await user.click(screen.getByRole('button', { name: 'Mostrar respuesta' }))
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText(/Tarjeta 2 de 4/)).toBeInTheDocument()
    expect(screen.queryByText(/Respuesta correcta/)).toBeNull()
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeEnabled()
  })

  it('filters by domain and by competency', async () => {
    const user = userEvent.setup()
    renderCards()
    await screen.findByText(/Tarjeta 1 de 4/)
    await user.selectOptions(screen.getByLabelText('Dominio'), 'D2')
    expect(screen.getByText(/Tarjeta 1 de 2/)).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Competencia'), 'people-t01')
    expect(screen.getByText(/Tarjeta 1 de 1/)).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Dominio'), '')
    expect(screen.getByText(/Tarjeta 1 de 2/)).toBeInTheDocument() // people-t01 in both domains
  })

  it('stores learned and hard cards under cph:v1:<certId>:flashcards and filters by them', async () => {
    const user = userEvent.setup()
    renderCards()
    await screen.findByText(/Tarjeta 1 de 4/)
    await user.click(screen.getByRole('button', { name: 'Marcar como aprendida' }))
    await user.click(screen.getByRole('button', { name: 'Marcar como difícil' }))
    const saved = loadFlashcards('clf-c02', undefined, scopeOf('clf-c02'))
    expect(saved.cards.a1).toMatchObject({ status: 'learned', hard: true })
    expect(localStorage.getItem(`cph:v1:clf-c02:${scopeOf('clf-c02')}:flashcards`)).not.toBeNull()
    await user.selectOptions(screen.getByLabelText('Estado'), 'aprendidas')
    expect(screen.getByText(/Tarjeta 1 de 1/)).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Estado'), 'pendientes')
    expect(screen.getByText(/Tarjeta 1 de 3/)).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Estado'), 'dificiles')
    expect(screen.getByText(/Tarjeta 1 de 1/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Volver a pendiente' }))
    expect(loadFlashcards('clf-c02', undefined, scopeOf('clf-c02')).cards.a1.status).toBe('pending')
  })

  it('shares favorites with the quiz and filters by them', async () => {
    const user = userEvent.setup()
    renderCards()
    await screen.findByText(/Tarjeta 1 de 4/)
    await user.selectOptions(screen.getByLabelText('Estado'), 'favoritas')
    expect(screen.getByText(/No hay tarjetas con este filtro/)).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Estado'), 'todas')
    await user.click(screen.getByRole('button', { name: 'Añadir a favoritas' }))
    expect(loadFavorites('clf-c02', undefined, scopeOf('clf-c02'))).toEqual(['a1'])
    await user.selectOptions(screen.getByLabelText('Estado'), 'favoritas')
    expect(screen.getByText(/Tarjeta 1 de 1/)).toBeInTheDocument()
  })

  it('loads old learned state after a reload and ignores corrupt flashcard data', async () => {
    localStorage.setItem(
      `cph:v1:clf-c02:${scopeOf('clf-c02')}:flashcards`,
      JSON.stringify({ version: 1, certId: 'clf-c02', cards: { a2: { status: 'learned', hard: false, updatedAt: '2026-01-01T00:00:00.000Z' } } }),
    )
    const user = userEvent.setup()
    renderCards()
    await screen.findByText(/Tarjeta 1 de 4/)
    await user.selectOptions(screen.getByLabelText('Estado'), 'aprendidas')
    expect(screen.getByText(/Tarjeta 1 de 1/)).toBeInTheDocument()
    expect(screen.getByText('Aprendida')).toBeInTheDocument()
    localStorage.setItem(`cph:v1:clf-c02:${scopeOf('clf-c02')}:flashcards`, '{"version":1,"certId":"clf-c02","cards":{"a2":{"status":"x"}}}')
    expect(loadFlashcards('clf-c02', undefined, scopeOf('clf-c02')).cards).toEqual({})
  })

  it('shows an error with retry when the bank fails to load', async () => {
    stubBanks({ 'clf-c02': questions }, { failBank: { 'clf-c02': 500 } })
    render(
      <MemoryRouter initialEntries={['/flashcards?cert=clf-c02']}>
        <App />
      </MemoryRouter>,
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(/No se pudo cargar el banco de CLF-C02/)
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })
})
