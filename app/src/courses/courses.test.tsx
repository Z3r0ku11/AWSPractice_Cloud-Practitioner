import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { clearDataCache } from '../hooks/useData'
import { stubBanks } from '../test/data'
import { makeBank } from '../test/fixtures'
import { buildSignInUrl, completeSignIn } from './auth'
import { isPaymentUrl } from './checkout'
import { coursesConfig, readConfig } from './config'
import CoursePractice from './CoursePractice'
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
    for (const bad of ['//evil.example', '/\\evil.example', 'https://evil.example', '', null]) expect(safeReturnPath(bad)).toBe('/mi-espacio')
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
    expect(url.searchParams.has('identity_provider')).toBe(false)
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ id_token: 'id' }) }))
    vi.stubGlobal('fetch', fetchMock)
    window.history.replaceState(null, '', `/?code=abc&state=${url.searchParams.get('state')}`)
    await completeSignIn(config)
    expect(getToken()).toBe('id')
    expect(window.location.search).toBe('')
    expect(window.location.hash).toBe('#/cursos/pmp-201')
  })
  it.each([
    ['Iniciar sesión con Google', 'Google'],
    ['Ingreso de administración', null],
  ])('"%s" opens the page of %s', async (name, provider) => {
    const before = coursesConfig.cognito
    coursesConfig.cognito = cognito
    const assign = vi.fn()
    vi.stubGlobal('location', { origin: 'https://site.example.com', pathname: '/', hostname: 'site.example.com', assign })
    stubBanks({}, { access: null })
    try {
      renderAt('/ingresar?volver=/cursos/pmp-201')
      await userEvent.setup().click(await screen.findByRole('button', { name }))
      await vi.waitFor(() => expect(assign).toHaveBeenCalledOnce())
    } finally {
      coursesConfig.cognito = before
    }
    expect(screen.queryByText(/microsoft|outlook/i)).toBeNull()
    const url = new URL(assign.mock.calls[0][0] as string)
    expect(url.origin + url.pathname).toBe('https://login.example.com/oauth2/authorize')
    expect(url.searchParams.get('identity_provider')).toBe(provider)
    expect(url.searchParams.get('redirect_uri')).toBe('https://site.example.com/')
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

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('without an API', () => {
  const { apiUrl } = coursesConfig
  beforeEach(() => {
    coursesConfig.apiUrl = null
    stubBanks({}, { access: null })
  })
  afterEach(() => {
    coursesConfig.apiUrl = apiUrl
  })

  it('the course page shows its outline and demo with enrolment closed', async () => {
    renderAt('/cursos/sm-101')
    expect(await screen.findByRole('heading', { level: 1, name: 'Scrum Master: fundamentos y práctica' })).toBeInTheDocument()
    expect(screen.getByText('Inscripciones aún no abiertas.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Inscribirme/ })).toBeNull()
    expect(screen.getByRole('heading', { name: 'Incluye un simulador de 80 preguntas en 60 minutos' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Prueba 3 preguntas' })).toBeInTheDocument()
    expect(screen.getByText(/not affiliated with Advanced Development Methods/)).toBeInTheDocument()
  })
  it('practice stays closed and the contact form says it is not available', async () => {
    renderAt('/practica')
    expect(await screen.findByRole('heading', { name: 'Esta sección es para inscritos' })).toBeInTheDocument()
    cleanup()
    renderAt('/contacto')
    expect(await screen.findByText('El formulario aún no está disponible.')).toBeInTheDocument()
  })
})

describe('access', () => {
  it('a visitor is asked to sign in, and comes back to the page', async () => {
    const fetchMock = stubBanks({ 'clf-c02': makeBank(2) }, { access: null })
    renderAt('/simulacro?cert=clf-c02')
    expect(await screen.findByRole('link', { name: /ingresar/ })).toHaveAttribute('href', '/ingresar?volver=%2Fsimulacro%3Fcert%3Dclf-c02')
    expect(fetchMock.mock.calls.some(([url]) => url.includes('/bank'))).toBe(false)
  })
  it('only the certifications that were bought can be opened', async () => {
    const fetchMock = stubBanks({ 'clf-c02': makeBank(2), 'aif-c01': makeBank(2) }, { access: ['clf-c02'] })
    renderAt('/panel/aif-c01')
    expect(await screen.findByText('Tu cuenta no tiene acceso vigente a las pruebas de AIF-C01.')).toBeInTheDocument()
    cleanup()
    renderAt('/formulas-pmp')
    expect(await screen.findByText(/no tiene acceso vigente a las pruebas de PMP 2026/)).toBeInTheDocument()
    cleanup()
    renderAt('/practica?cert=aif-c01')
    expect(await screen.findByLabelText('Certificación')).toHaveValue('clf-c02')
    expect(screen.queryByRole('option', { name: /AIF-C01/ })).toBeNull()
    expect(fetchMock.mock.calls.some(([url]) => url.includes('aif-c01/bank'))).toBe(false)
  })
})

describe('prices', () => {
  const catalog = { courses: [], practice: [{ certificationId: 'clf-c02', product: { productId: 'p', active: true, priceClp: 12345 } }] }
  const stubCatalog = () => {
    const base = globalThis.fetch as unknown as (url: string) => Promise<Response>
    vi.stubGlobal('fetch', vi.fn(async (url: string) => (url.endsWith('/api/catalog') ? { ok: true, status: 200, json: async () => catalog } : base(url))))
  }
  it('are not shown without a session, even if the API sent them', async () => {
    stubBanks({}, { access: null })
    stubCatalog()
    renderAt('/certificaciones/clf-c02')
    expect(await screen.findByRole('link', { name: 'Inscribirme' })).toBeInTheDocument()
    expect(screen.queryByText(/12\.345/)).toBeNull()
  })
  it('are shown after signing in', async () => {
    stubBanks({}, { access: [] })
    stubCatalog()
    renderAt('/certificaciones/clf-c02')
    expect(await screen.findByText(/12\.345/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Inscribirme en las pruebas' })).toBeEnabled()
  })
})

describe('AWS courses', () => {
  const reference = { topic: 1, name: 'Tema de ejemplo', document: 'guia-saa-c03', section: '1.1', url: 'https://docs.aws.amazon.com/ejemplo.html' }
  const lesson = { lessonId: 'saa-101-c01', title: 'Clase 1. Ejemplo', estimatedMinutes: 30, body: '', references: [reference] }
  const course = { courseId: 'saa-101', title: 'Ejemplo', modules: [{ moduleId: 'm1', title: 'Módulo de ejemplo', summary: '', lessons: [lesson] }], product: null }

  it('say what they include, link the documents of AWS, and have no price yet', async () => {
    stubBanks({}, { access: [] })
    const base = globalThis.fetch as unknown as (url: string) => Promise<Response>
    vi.stubGlobal('fetch', vi.fn(async (url: string) => (url.endsWith('/api/catalog') ? { ok: true, status: 200, json: async () => ({ courses: [course] }) } : base(url))))
    renderAt('/cursos/saa-101')
    expect(await screen.findByRole('link', { name: /Tema de ejemplo: Guía del examen SAA-C03, tarea 1\.1/ })).toHaveAttribute('href', reference.url)
    expect(screen.getAllByText(/15 sesiones de hasta 2 horas, más un simulador de 130 minutos/).length).toBeGreaterThan(0)
    expect(screen.getByRole('heading', { name: /simulador de 65 preguntas en 130 minutos/ })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Este curso incluye' })).toHaveTextContent(/15 clases de 28 a 41 minutos.*17 recursos descargables.*Simulador de 65 preguntas.*Certificado del curso \(no oficial\)/)
    expect(screen.getByRole('link', { name: 'Pruebas de práctica SAA-C03: van aparte' })).toHaveAttribute('href', '/certificaciones/saa-c03')
    expect(screen.queryByText(/365 días|preguntas para practicar/)).toBeNull()
    expect(screen.queryByText(/PMBOK/)).toBeNull()
    expect(screen.queryByText(/\$/)).toBeNull()
  })
})

describe('artificial intelligence courses', () => {
  it('say what they include and never call their final test an exam', async () => {
    stubBanks({}, { access: null })
    renderAt('/cursos/ia-n3')
    expect(await screen.findByRole('heading', { level: 1, name: 'IA en la práctica 3: Construir' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Este curso incluye' })).toHaveTextContent(
      /9 clases de 26 a 35 minutos.*Unas 6 horas.*12 recursos descargables.*Evaluación final de 20 preguntas.*Certificado del curso \(no oficial\)/,
    )
    expect(screen.getByText(/9 sesiones de menos de 1 hora, más una evaluación final de 30 minutos/)).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Qué necesitas' })).toHaveTextContent(/Python/)
    expect(screen.getByText(/no preparan para una certificación oficial/)).toBeInTheDocument()
    expect(screen.getByRole('main')).not.toHaveTextContent(/simulador|examen|\$/i)
  })
})

describe('a question with two right answers', () => {
  const question = {
    questionId: 'q', type: 'multiple' as const, stem: '¿Qué números son pares? (Elige dos)', domain: 'General', answer: null, explanation: 'Explicación inventada.',
    choices: [['a', 'Dos', true], ['b', 'Tres', false], ['c', 'Seis', true]].map(([id, text, correct]) => ({ id, text, correct }) as { id: string; text: string; correct: boolean }),
  }
  it.each([
    [['Dos'], 'Incorrecto'],
    [['Dos', 'Tres'], 'Incorrecto'],
    [['Dos', 'Seis'], 'Correcto'],
  ])('with %j is %s', async (picked, result) => {
    localStorage.clear()
    const user = userEvent.setup()
    render(<CoursePractice courseId="saa-101" blockId="b" questions={[question]} />)
    for (const name of picked) await user.click(screen.getByRole('checkbox', { name }))
    await user.click(screen.getByRole('button', { name: 'Comprobar respuesta' }))
    expect(screen.getByText(result, { exact: true })).toBeInTheDocument()
  })
})
