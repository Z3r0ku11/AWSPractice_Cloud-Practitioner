import { render, screen, within, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { getCertification } from '../certifications'
import CertCard from './CertCard'

const clf = getCertification('clf-c02')!

function renderCard(props: Partial<React.ComponentProps<typeof CertCard>>) {
  render(
    <MemoryRouter>
      <CertCard cert={clf} total={null} {...props} />
    </MemoryRouter>,
  )
  return within(screen.getByRole('article'))
}

describe('CertCard question count states', () => {
  it('A: active bank with questions shows the real count and the way to its page', () => {
    const card = renderCard({ total: 12 })
    expect(card.getByText('12 preguntas')).toBeInTheDocument()
    expect(card.queryByText('Banco en preparación')).toBeNull()
    expect(card.getByRole('link', { name: /Ver pruebas/ })).toHaveAttribute('href', '/certificaciones/clf-c02')
  })
  it('never offers to practise from the public card', () => {
    expect(renderCard({ total: 12 }).queryByRole('link', { name: /Practicar/ })).toBeNull()
  })
  it('B: no active questions shows "Banco en preparación"', () => {
    const card = renderCard({ total: 0 })
    expect(card.getByText('0 preguntas')).toBeInTheDocument()
    expect(card.getByText('Banco en preparación')).toBeInTheDocument()
  })
  it('C: unknown count shows "Sin datos", not 0', () => {
    const card = renderCard({ total: null })
    expect(card.getByText('Sin datos')).toBeInTheDocument()
    expect(card.queryByText('0 preguntas')).toBeNull()
    expect(card.queryByText('Banco en preparación')).toBeNull()
  })
  it('D: load error shows the error state and a working retry', () => {
    const onRetry = vi.fn()
    const card = renderCard({ total: null, error: 'HTTP 500', onRetry })
    expect(card.getByText(/No se pudo cargar el conteo/)).toBeInTheDocument()
    expect(card.queryByText('0 preguntas')).toBeNull()
    fireEvent.click(card.getByRole('button', { name: 'Reintentar' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})
