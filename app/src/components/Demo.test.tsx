import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, it } from 'vitest'
import { demoFor } from '../content/demoQuestions'
import Demo from './Demo'

const [first, second, third] = demoFor('capm-101')
const option = (q: typeof first, right: boolean) => q.options.find((o) => (o.id === q.correct) === right)!.text

it('walks through three questions, explains each one and shows the result', async () => {
  const user = userEvent.setup()
  render(
    <MemoryRouter>
      <Demo title="Demo" offers={[{ id: 'capm-101', label: 'CAPM', next: { to: '/cursos/capm-101', label: 'Seguir' } }]} />
    </MemoryRouter>,
  )
  expect(screen.queryByText(first.why)).toBeNull()
  await user.click(screen.getByRole('button', { name: new RegExp(option(first, false)) }))
  expect(screen.getByRole('status')).toHaveTextContent(`No era esa. ${first.why}`)
  await user.click(screen.getByRole('button', { name: 'Siguiente pregunta' }))
  await user.click(screen.getByRole('button', { name: new RegExp(option(second, true)) }))
  await user.click(screen.getByRole('button', { name: 'Siguiente pregunta' }))
  await user.click(screen.getByRole('button', { name: new RegExp(option(third, true)) }))
  await user.click(screen.getByRole('button', { name: 'Ver mi resultado' }))
  expect(screen.getByText('Acertaste 2 de 3.')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Seguir' })).toHaveAttribute('href', '/cursos/capm-101')
})
