import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { clearDataCache } from '../hooks/useData'
import { stubBanks } from '../test/data'
import { buildSignInUrl, completeSignIn } from './auth'
import { isPaymentUrl } from './checkout'
import { readConfig } from './config'
import { getToken, safeReturnPath, setToken } from './session'

// The course pages load on demand. Loading them here keeps their first import, slow when every test file runs at once,
// out of the time that findBy waits.
beforeAll(async () => {
  await import('./pages')
}, 30_000)

afterEach(() => {
  clearDataCache()
  vi.unstubAllGlobals()
  sessionStorage.clear()
  setToken(null)
  window.history.replaceState(null, '', '/')
})

describe('configuration', () => {
  it('accepts https, or http on this machine only', () => {
    expect(readConfig({ VITE_COURSES_API_URL: 'https://api.example.com/' }).apiUrl).toBe('https://api.example.com')
    expect(readConfig({ VITE_COURSES_API_URL: 'http://localhost:4000' }).apiUrl).toBe('http://localhost:4000')
    expect(readConfig({ VITE_COURSES_API_URL: 'http://api.example.com' }).apiUrl).toBeNull()
    expect(readConfig({}).apiUrl).toBeNull()
  })
  it('never enables the simulated sign-in against a remote API', () => {
    const on = { VITE_COURSES_SIMULATED_LOGIN: '1' }
    expect(readConfig({ ...on, VITE_COURSES_API_URL: 'https://api.example.com' }).simulatedLogin).toBe(false)
    expect(readConfig({ ...on, VITE_COURSES_API_URL: 'http://localhost:4000' }).simulatedLogin).toBe(true)
  })
})

describe('redirect safety', () => {
  it('only returns to internal routes', () => {
    expect(safeReturnPath('/cursos/pmp-201')).toBe('/cursos/pmp-201')
    for (const bad of ['//evil.example', '/\\evil.example', 'https://evil.example', '', null]) expect(safeReturnPath(bad)).toBe('/campus')
  })
  it('only sends the payment to Transbank or to the configured API', () => {
    expect(isPaymentUrl('https://webpay3g.transbank.cl/webpayserver/initTransaction', null)).toBe(true)
    expect(isPaymentUrl('http://webpay3g.transbank.cl/x', null)).toBe(false)
    expect(isPaymentUrl('https://webpay3g.transbank.cl.evil.example/x', 'http://localhost:4000')).toBe(false)
    expect(isPaymentUrl('http://localhost:4000/api/sim-webpay/pay', 'http://localhost:4000')).toBe(true)
  })
})

describe('Cognito sign-in', () => {
  const cognito = { domain: 'https://login.example.com', clientId: 'client' }
  const config = { apiUrl: null, cognito, simulatedLogin: false }

  it('exchanges the code with PKCE and goes back to the page', async () => {
    const url = new URL(await buildSignInUrl(cognito, '/cursos/pmp-201'))
    expect(url.searchParams.get('code_challenge_method')).toBe('S256')
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ id_token: 'id' }) }))
    vi.stubGlobal('fetch', fetchMock)
    window.history.replaceState(null, '', `/?code=abc&state=${url.searchParams.get('state')}`)
    await completeSignIn(config)
    expect(getToken()).toBe('id')
    expect(window.location.search).toBe('')
    expect(window.location.hash).toBe('#/cursos/pmp-201')
  })
  it('rejects a response that this browser did not start', async () => {
    await buildSignInUrl(cognito, '/campus')
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    window.history.replaceState(null, '', '/?code=abc&state=other')
    await completeSignIn(config)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(getToken()).toBeNull()
    expect(window.location.hash).toBe('#/ingresar?error=1')
  })
})

it('without an API the section shows the outline with enrolment closed', async () => {
  stubBanks({})
  render(
    <MemoryRouter initialEntries={['/cursos/sm-101']}>
      <App />
    </MemoryRouter>,
  )
  expect(await screen.findByRole('heading', { level: 1, name: 'Scrum Master: fundamentos y práctica' })).toBeInTheDocument()
  expect(screen.getByText('Inscripciones aún no abiertas.')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Comprar/ })).toBeNull()
  expect(screen.getByText(/not affiliated with Advanced Development Methods/)).toBeInTheDocument()
})
