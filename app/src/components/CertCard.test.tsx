import { render, screen, within, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { getCertification } from '../certifications'
import CertCard from './CertCard'

const clf = getCertification('clf-c02')!

function renderCard(props: Partial<React.ComponentProps<typeof CertCard>>) {
  render(
    <MemoryRouter>
      <CertCard cert={clf} total={null} answered={0} {...props} />
    </MemoryRouter>,
  )
  return within(screen.getByRole('article'))
}

describe('CertCard question count states', () => {
  it('A: authorized bank with questions shows the real count and Practicar', () => {
    const card = renderCard({ total: 1713 })
    expect(card.getByText('1713')).toBeInTheDocument()
    expect(card.queryByText('Banco en preparación')).toBeNull()
    expect(card.getByRole('link', { name: /Practicar/ })).toBeInTheDocument()
  })

  it('B: authorized empty bank shows "0 preguntas" and "Banco en preparación"', () => {
    const card = renderCard({ total: 0 })
    expect(card.getByText('0 preguntas')).toBeInTheDocument()
    expect(card.getByText('Banco en preparación')).toBeInTheDocument()
    expect(card.queryByRole('link', { name: /Practicar/ })).toBeNull()
  })

  it('C: unknown count shows "Sin datos", not 0', () => {
    const card = renderCard({ total: null })
    expect(card.getAllByText('Sin datos', { selector: 'dd' })).toHaveLength(2) // Preguntas and Progreso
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

