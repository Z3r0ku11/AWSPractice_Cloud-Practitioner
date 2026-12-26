import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { formatAnswer, generateScenario } from '../engines/formulas'
import { clearDataCache } from '../hooks/useData'
import { stubBanks } from '../test/data'

async function renderPage() {
  stubBanks({})
  render(
    <MemoryRouter initialEntries={['/formulas-pmp']}>
      <App />
    </MemoryRouter>,
  )
  await screen.findByRole('heading', { level: 1, name: 'Fórmulas PMP' })
}

afterEach(() => {
  clearDataCache()
  vi.unstubAllGlobals()
})

describe('Fórmulas PMP', () => {
  it('shows a reproducible scenario and the formula summary in Spanish', async () => {
    await renderPage()
    const s = generateScenario('CPI', 1)
    expect(screen.getByRole('heading', { level: 1, name: 'Fórmulas PMP' })).toBeInTheDocument()
    expect(screen.getByText(s.statement)).toBeInTheDocument()
    expect(screen.getByText(s.question)).toBeInTheDocument()
    expect(screen.getByRole('table', { name: 'Fórmulas' })).toBeInTheDocument()
  })

  it('accepts the right answer (also with a decimal comma) and rejects a wrong one', async () => {
    const user = userEvent.setup()
    await renderPage()
    const s = generateScenario('CPI', 1)
    const box = screen.getByLabelText(/Tu respuesta/)
    await user.type(box, String(s.answer + 0.5))
    await user.click(screen.getByRole('button', { name: 'Comprobar' }))
    expect(screen.getByRole('status')).toHaveTextContent('Incorrecto')
    await user.clear(box)
    await user.type(box, s.answer.toFixed(2).replace('.', ','))
    await user.click(screen.getByRole('button', { name: 'Comprobar' }))
    expect(screen.getByRole('status')).toHaveTextContent('Correcto.')
    expect(screen.getByText(/Aciertos en esta sesión: 1 de 2/)).toBeInTheDocument()
  })

  it('asks for a number when the answer is not numeric', async () => {
    const user = userEvent.setup()
    await renderPage()
    await user.type(screen.getByLabelText(/Tu respuesta/), 'abc')
    await user.click(screen.getByRole('button', { name: 'Comprobar' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/Escribe un número/)
  })

  it('shows the worked solution', async () => {
    const user = userEvent.setup()
    await renderPage()
    expect(screen.queryByRole('heading', { name: 'Solución' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Ver solución' }))
    expect(screen.getByRole('heading', { name: 'Solución' })).toBeInTheDocument()
    expect(screen.getByText(`Respuesta: ${formatAnswer(generateScenario('CPI', 1))}`)).toBeInTheDocument()
  })

  it('switches formula and reproduces a scenario from its seed', async () => {
    const user = userEvent.setup()
    await renderPage()
    await user.selectOptions(screen.getByLabelText('Fórmula'), 'RUTA_CRITICA')
    const first = generateScenario('RUTA_CRITICA', 1)
    expect(screen.getByText(first.question)).toBeInTheDocument()
    expect(screen.getByRole('table', { name: 'Actividades de la red' })).toBeInTheDocument()
    const seed = screen.getByLabelText('Semilla del escenario')
    await user.clear(seed)
    await user.type(seed, '77')
    await user.click(screen.getByRole('button', { name: 'Usar semilla' }))
    expect(screen.getByText(generateScenario('RUTA_CRITICA', 77).statement)).toBeInTheDocument()
  })

  it('is listed in the navigation', async () => {
    await renderPage()
    const nav = within(screen.getByRole('navigation', { name: 'Principal' }))
    expect(nav.getByRole('link', { name: 'Fórmulas PMP' })).toHaveAttribute('href', '/formulas-pmp')
  })
})
