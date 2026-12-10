import { render, screen, within, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { getCertification } from '../certifications'
import { resolveCert } from '../lib/activeBank'
import CertCard from './CertCard'

const clf = getCertification('clf-c02')!
const activeClf = resolveCert(clf, {
  certifications: {
    'clf-c02': {
      total: 12,
      byDomain: {},
      byType: {},
      banks: [{ bankId: 'clf-c02-es', language: 'es', version: '1.0.0', lifecycle: 'ACTIVE', total: 12 }],
    },
  },
})

function renderCard(props: Partial<React.ComponentProps<typeof CertCard>>) {
  render(
    <MemoryRouter>
      <CertCard cert={clf} total={null} answered={0} {...props} />
    </MemoryRouter>,
  )
  return within(screen.getByRole('article'))
}

describe('CertCard question count states', () => {
  it('A: active bank with questions shows the real count and an enabled Practicar link', () => {
    const card = renderCard({ cert: activeClf, total: 12 })
    expect(card.getByText('12')).toBeInTheDocument()
    expect(card.getByText('Disponible')).toBeInTheDocument()
    expect(card.queryByText('Banco en preparación')).toBeNull()
    expect(card.getByRole('link', { name: /Practicar/ })).toBeInTheDocument()
  })
  it('B: no active questions shows "Banco en preparación", "0 preguntas activas" and a disabled Practicar', () => {
    const card = renderCard({ total: 0 })
    expect(card.getByText('0 preguntas activas')).toBeInTheDocument()
    expect(card.getByText('Banco en preparación')).toBeInTheDocument()
    expect(card.queryByRole('link', { name: /Practicar/ })).toBeNull()
    expect(card.getByRole('button', { name: /Practicar/ })).toBeDisabled()
    expect(card.getByText(/Sin preguntas activas: no se puede iniciar la práctica/)).toBeInTheDocument()
  })
  it('C: unknown count shows "Sin datos", not 0, and cannot start', () => {
    const card = renderCard({ total: null })
    expect(card.getAllByText('Sin datos', { selector: 'dd' })).toHaveLength(2) // Preguntas and Progreso
    expect(card.queryByText('0 preguntas activas')).toBeNull()
    expect(card.queryByText('Banco en preparación')).toBeNull()
    expect(card.getByRole('button', { name: /Practicar/ })).toBeDisabled()
  })
  it('D: load error shows the error state and a working retry', () => {
    const onRetry = vi.fn()
    const card = renderCard({ total: null, error: 'HTTP 500', onRetry })
    expect(card.getByText(/No se pudo cargar el conteo/)).toBeInTheDocument()
    expect(card.queryByText('0 preguntas activas')).toBeNull()
    fireEvent.click(card.getByRole('button', { name: 'Reintentar' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})
