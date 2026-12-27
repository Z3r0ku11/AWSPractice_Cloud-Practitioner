import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { certifications, getCertification } from '../certifications'
import { studyUnits } from '../content/study'
import { clearDataCache } from '../hooks/useData'
import { stubBanks } from '../test/data'
import { makeQuestion } from '../test/fixtures'

afterEach(() => {
  clearDataCache()
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('study content integrity', () => {
  it('has unique ids and units that point at real domains and ECO tasks', () => {
    expect(new Set(studyUnits.map((u) => u.id)).size).toBe(studyUnits.length)
    for (const u of studyUnits) {
      const cert = getCertification(u.certId)!
      expect(cert, u.id).toBeDefined()
      expect(cert.domains.some((d) => d.id === u.domainId), u.id).toBe(true)
      if (u.taskId !== null) {
        const task = cert.ecoTasks?.find((t) => t.id === u.taskId)
        expect(task?.domainId, u.id).toBe(u.domainId)
      }
    }
  })
  it('covers every domain of every certification', () => {
    for (const c of certifications) {
      for (const d of c.domains) {
        expect(studyUnits.some((u) => u.certId === c.id && u.domainId === d.id), `${c.id}/${d.id}`).toBe(true)
      }
    }
  })
  it('flags origin, review date and references; never states a page number', () => {
    for (const u of studyUnits) {
      expect(['propio', 'terceros']).toContain(u.origin)
      expect(u.reviewedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(u.references.length, u.id).toBeGreaterThan(0)
      expect(u.keyPoints.length, u.id).toBeGreaterThan(0)
      for (const r of u.references) {
        expect(r.url).toMatch(/^https:\/\//)
        expect(r.page).toBeNull()
      }
    }
  })
})

describe('Centro de estudio', () => {
  it('lists own units with origin, review date and references, in Spanish', async () => {
    stubBanks({})
    render(
      <MemoryRouter initialEntries={['/centro-estudio?cert=clf-c02']}>
        <App />
      </MemoryRouter>,
    )
    expect(await screen.findByRole('heading', { level: 1, name: 'Centro de estudio' })).toBeInTheDocument()
    const unit = screen.getByRole('article', { name: 'Seguridad y responsabilidad compartida' })
    expect(within(unit).getByText('Contenido propio')).toBeInTheDocument()
    expect(within(unit).getByText(/Revisado el 5 de diciembre de 2026/)).toBeInTheDocument()
    const link = within(unit).getByRole('link', { name: /Modelo de responsabilidad compartida/ })
    expect(link).toHaveAttribute('href', 'https://aws.amazon.com/compliance/shared-responsibility-model/')
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
  })

  it('launches the related quiz: the link prefills Práctica with the domain', async () => {
    const user = userEvent.setup()
    stubBanks({ 'clf-c02': ['D1', 'D2', 'D2', 'D3'].map((d, i) => makeQuestion('q' + i, { domainId: d })) })
    render(
      <MemoryRouter initialEntries={['/centro-estudio?cert=clf-c02']}>
        <App />
      </MemoryRouter>,
    )
    const unit = await screen.findByRole('article', { name: 'Seguridad y responsabilidad compartida' })
    const quiz = await within(unit).findByRole('link', { name: /Practicar este tema/ })
    expect(quiz).toHaveAttribute('href', '/practica?cert=clf-c02&selection=domain&domain=D2')
    await user.click(quiz)
    expect(await screen.findByLabelText('Selección de preguntas')).toHaveValue('domain')
    expect(screen.getByLabelText('Dominio')).toHaveValue('D2')
    expect(screen.getByLabelText(/Número de preguntas/)).toHaveAttribute('max', '2')
  })

  it('links task units to the competency selection and marks PMBOK links as pending human review', async () => {
    stubBanks({ 'pmp-2026': [makeQuestion('t1', { certificationId: 'pmp-2026', domainId: 'people', taskId: 'people-t02' })] })
    render(
      <MemoryRouter initialEntries={['/centro-estudio?cert=pmp-2026']}>
        <App />
      </MemoryRouter>,
    )
    const unit = await screen.findByRole('article', { name: 'Gestionar conflictos' })
    expect(await within(unit).findByRole('link', { name: /Practicar este tema/ })).toHaveAttribute(
      'href',
      '/practica?cert=pmp-2026&selection=competency&task=people-t02',
    )
    expect(within(unit).getByText(/pendiente de revisión humana/)).toBeInTheDocument()
    expect(within(unit).getAllByText(/Página: Sin datos/).length).toBeGreaterThan(0)
  })
  it('disables Practicar este tema and explains Banco en preparación when the certification has no active bank', async () => {
    stubBanks({})
    render(
      <MemoryRouter initialEntries={['/centro-estudio?cert=pmp-2026']}>
        <App />
      </MemoryRouter>,
    )
    const unit = await screen.findByRole('article', { name: 'Gestionar conflictos' })
    expect(within(unit).queryByRole('link', { name: /Practicar este tema/ })).toBeNull()
    expect(within(unit).getByRole('button', { name: /Practicar este tema/ })).toBeDisabled()
    expect(within(unit).getByText(/Banco en preparación/)).toBeInTheDocument()
  })

  it('filters units by domain', async () => {
    stubBanks({})
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/centro-estudio?cert=pmp-2026']}>
        <App />
      </MemoryRouter>,
    )
    await screen.findByRole('article', { name: 'Gestionar conflictos' })
    await user.selectOptions(screen.getByLabelText('Dominio'), 'process')
    expect(screen.queryByRole('article', { name: 'Gestionar conflictos' })).toBeNull()
    expect(screen.getByRole('article', { name: /Planificar y gestionar las finanzas/ })).toBeInTheDocument()
  })

  it('keeps the old /mi-estudio address working', async () => {
    stubBanks({})
    render(
      <MemoryRouter initialEntries={['/mi-estudio']}>
        <App />
      </MemoryRouter>,
    )
    expect(await screen.findByRole('heading', { level: 1, name: 'Centro de estudio' })).toBeInTheDocument()
  })
})
