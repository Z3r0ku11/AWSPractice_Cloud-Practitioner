import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import type { Order } from '../src/courses/types'
import { acceptTerms, fakeCoursesApi } from './courses-api'
import { openFromNav } from './helpers'

const signIn = async (page: Page) => {
  await page.getByLabel('Nombre').fill('Persona Ejemplo')
  await page.getByLabel('Correo electrónico').fill('persona@example.com')
  await page.getByRole('button', { name: 'Ingresar' }).click()
}
const SECTIONS = ['', 'cursos', 'pruebas', 'calificaciones', 'certificados', 'compras', 'cuenta']
const spaceMenu = (page: Page) => page.getByRole('navigation', { name: 'Mi espacio' })
const openSection = async (page: Page, name: string) => {
  await spaceMenu(page).getByRole('link', { name }).click()
  await expect(page.getByRole('heading', { level: 1, name })).toBeFocused()
}
const openEnrolled = async (page: Page, route: string) => {
  await page.goto('/')
  await page.evaluate(() => sessionStorage.setItem('cph:v1:courses:token', 'test-token'))
  await page.goto(route)
  await page.reload()
}

test('buy a course: sign in, pay, enter the campus', async ({ page }) => {
  const api = await fakeCoursesApi(page)
  await page.goto('/')
  await page.getByRole('link', { name: /Ver curso.*examen PMP/ }).click()
  // The price needs a session.
  await expect(page.getByRole('link', { name: 'Inscribirme' })).toBeVisible()
  await expect(page.getByText('$')).toHaveCount(0)
  await page.getByRole('link', { name: 'Inscribirme' }).click()
  await signIn(page)
  await expect(page.getByText('$79.990')).toBeVisible()
  await acceptTerms(page)
  await page.getByRole('button', { name: 'Inscribirme en el curso' }).click()
  await expect(page.getByText('Tu inscripción quedó confirmada')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Simulacro con reloj' })).toHaveAttribute('href', '#/simulacro?cert=pmp-2026')
  expect(api.calls.find((c) => c.path === '/api/checkout')?.body).toEqual({ productId: 'prod-pmp-201', clientAmount: 79990, noWithdrawal: { accepted: true, version: '2026-12-28' } })
})

test('the menu grows with the purchase, only with what was paid', async ({ page }) => {
  const api = await fakeCoursesApi(page)
  await openEnrolled(page, '/#/mi-espacio')
  const nav = page.getByRole('navigation', { name: 'Principal' })
  await expect(page.getByText(/Todavía no tienes cursos ni pruebas/)).toBeVisible()
  await expect(nav.getByRole('button')).toHaveCount(0)
  api.enrolled = true
  await page.reload()
  await nav.getByRole('button', { name: 'Estudiar' }).click()
  await expect(nav.getByRole('link', { name: 'Curso PMP' })).toBeVisible()
  await expect(nav.getByRole('link', { name: /CAPM|Scrum/ })).toHaveCount(0)
  await openFromNav(page, 'Mis calificaciones')
  await expect(page.getByRole('row', { name: /Simulacro de ejemplo.*82 %.*70 %.*Aprobado/ })).toBeVisible()
  await expect(page.getByRole('row', { name: /Cuestionario de ejemplo.*50 %.*Por mejorar/ })).toBeVisible()
  await page.getByRole('main').getByRole('button', { name: 'Cerrar sesión' }).click()
  await expect(nav.getByRole('button')).toHaveCount(0)
})

test('buy only the practice tests, without a course', async ({ page }) => {
  const api = await fakeCoursesApi(page)
  await page.goto('/#/certificaciones/clf-c02')
  await page.getByRole('link', { name: 'Inscribirme' }).click()
  await signIn(page)
  await expect(page.getByText('$14.990')).toBeVisible()
  await acceptTerms(page)
  await page.getByRole('button', { name: 'Inscribirme en las pruebas' }).click()
  await expect(page.getByText('Tu inscripción quedó confirmada. Ya puedes practicar.')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: 'CLF-C02: panel' })).toBeVisible()
  expect(api.calls.find((c) => c.path === '/api/checkout')?.body).toEqual({ productId: 'prod-practica-clf-c02', clientAmount: 14990, noWithdrawal: { accepted: true, version: '2026-12-28' } })
  await page.goto('/#/panel/pmp-2026')
  await expect(page.getByText(/no tiene acceso vigente a las pruebas de PMP 2026/)).toBeVisible()
  await page.getByRole('link', { name: 'Mi espacio' }).first().click()
  await page.getByRole('link', { name: 'Practicar CLF-C02' }).click()
  await expect(page.getByLabel('Certificación')).toHaveValue('clf-c02')
})

test('the contact form sends the message and shows no address', async ({ page }) => {
  const api = await fakeCoursesApi(page)
  await page.goto('/#/contacto')
  await expect(page.getByText(/@/)).toHaveCount(0)
  await page.getByLabel('Nombre').fill('Persona Ejemplo')
  await page.getByLabel('Tu correo electrónico').fill('persona@example.com')
  await page.getByLabel('Tema').selectOption('capm-101')
  await page.getByLabel('Mensaje').fill('Hola, quiero saber más del curso.')
  await page.getByRole('button', { name: 'Enviar mensaje' }).click()
  await expect(page.getByRole('status')).toContainText('Recibimos tu mensaje')
  expect(api.calls.find((c) => c.path === '/api/contact')?.body).toEqual({
    name: 'Persona Ejemplo', email: 'persona@example.com', topic: 'capm-101', message: 'Hola, quiero saber más del curso.', website: '',
  })
})

test('a rejected payment gives no access', async ({ page }) => {
  await fakeCoursesApi(page, { payment: 'rejected' })
  await openEnrolled(page, '/#/cursos/pmp-201')
  await acceptTerms(page)
  await page.getByRole('button', { name: 'Inscribirme en el curso' }).click()
  await expect(page.getByRole('heading', { name: 'El pago fue rechazado' })).toBeVisible()
  // A hand-written success address does not claim a purchase either.
  await page.goto('/#/campus/pmp-201?compra=ok')
  await expect(page.getByRole('heading', { name: 'No tienes acceso a este curso' })).toBeVisible()
  await expect(page.getByText('Tu inscripción quedó confirmada')).toHaveCount(0)
  await page.goto('/#/campus/pmp-201/evaluacion/final')
  await expect(page.getByRole('heading', { name: 'No tienes acceso a este curso' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ver el curso' })).toHaveAttribute('href', '#/cursos/pmp-201')
  await expect(page.getByRole('button', { name: 'Reintentar' })).toHaveCount(0)
})

test('paid pages ask to sign in, and an expired session asks again', async ({ page }) => {
  await fakeCoursesApi(page, { enrolled: true })
  await page.goto('/#/campus/pmp-201/leccion/l2')
  await expect(page.getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute('href', /volver=%2Fcampus%2Fpmp-201%2Fleccion%2Fl2/)
  await page.evaluate(() => sessionStorage.setItem('cph:v1:courses:token', 'expired'))
  await page.reload()
  await expect(page.getByRole('link', { name: 'Iniciar sesión' })).toBeVisible()
  expect(await page.evaluate(() => sessionStorage.getItem('cph:v1:courses:token'))).toBeNull()
})

test('a lesson advances step by step, resumes where it was left and leads to the next one', async ({ page }) => {
  await fakeCoursesApi(page, { enrolled: true })
  await openEnrolled(page, '/#/campus/pmp-201/leccion/l1')
  await expect(page.getByRole('cell', { name: '2' })).toBeVisible()
  await expect(page.getByText('Clase 1 de 2')).toBeVisible()
  await expect(page.getByText(/^Paso/)).toHaveCount(0)
  await expect(page.getByText('Clase completada.')).toBeVisible()
  await page.getByRole('link', { name: 'Siguiente clase: Segunda lección' }).click()

  await expect(page.getByText('Paso 1 de 3')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Atrás' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Seguir' }).click()
  await expect(page.getByRole('region', { name: 'Paso 2 de 3' })).toBeFocused()
  await expect(page.getByText('Contenido inventado')).toHaveCount(0)
  await page.waitForTimeout(1100)

  const list = page.getByRole('complementary', { name: 'Contenido del curso' })
  await expect(list.getByRole('listitem').filter({ hasText: '1. Lección de ejemplo' }).getByRole('img', { name: 'Completada' })).toBeVisible()
  await expect(list.getByRole('link', { name: '2. Segunda lección' })).toHaveAttribute('aria-current', 'page')
  await expect(list.getByText('1 de 2 · 10 min')).toBeVisible()
  await list.getByRole('button', { name: 'Recursos de Segunda lección' }).click()
  const download = page.waitForEvent('download')
  await list.getByRole('button', { name: 'Descargar Planilla de ejemplo (Excel)' }).click()
  expect((await download).suggestedFilename()).toBe('planilla-ejemplo.xlsx')
  await page.getByRole('link', { name: 'Volver al curso' }).click()
  await expect(page.getByRole('button', { name: 'Descargar Glosario de ejemplo (PDF)' })).toBeVisible()
  await expect(page.getByText('1 de 2 completadas')).toBeVisible()
  await page.getByRole('link', { name: 'Continuar: Segunda lección' }).click()
  await expect(page.getByText('Paso 2 de 3. Seguimos donde quedaste.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Segundo paso' })).toBeVisible()
  await page.getByRole('button', { name: 'Seguir' }).click()
  await expect(page.getByRole('button', { name: 'Seguir' })).toHaveCount(0)
  await expect(page.getByText('Clase completada.')).toBeVisible()
  await page.getByRole('link', { name: 'Comprueba lo aprendido: ' }).click()
  await expect(page).toHaveURL(/evaluacion\/m1-practica/)
  await page.goto('/#/campus/pmp-201')
  await expect(page.getByText('2 de 2 completadas')).toBeVisible()
})

test('the suggested plan shows the blocks of each session, and there is a list by module', async ({ page }) => {
  await fakeCoursesApi(page, { enrolled: true, plans: true })
  await openEnrolled(page, '/#/campus/pmp-201')
  const session = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Sesión 1. Sesión de ejemplo' }) })
  await expect(session.getByText('0 de 4 · 2 h, más 10 min de pausa')).toBeVisible()
  await expect(session.getByText('Pausa sugerida: 10 min')).toBeVisible()
  await expect(session.getByRole('link', { name: '1. Lección de ejemplo' })).toHaveAttribute('href', '#/campus/pmp-201/leccion/l1')
  await expect(session.getByRole('link', { name: 'Preguntas de ejemplo' })).toHaveAttribute('href', '#/campus/pmp-201/bloque/s1-c')
  // Only what the API does not record can be ticked, and the tick is saved in the account.
  await expect(session.getByRole('checkbox')).toHaveCount(3)
  await session.getByRole('checkbox', { name: 'Hecho: Caso de ejemplo' }).check()
  await expect(session.getByText('1 de 4 · 2 h')).toBeVisible()
  await page.reload()
  await expect(session.getByText('1 de 4 · 2 h')).toBeVisible()
  await page.getByRole('button', { name: 'Por módulo' }).click()
  await expect(session).toBeHidden()
  await expect(page.getByText('Módulo de ejemplo')).toBeVisible()
})

test('a personal plan: choose days and time, up to three months, and place the late blocks again', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-01-05T15:00:00'))
  const api = await fakeCoursesApi(page, { enrolled: true, plans: true })
  await openEnrolled(page, '/#/campus/pmp-201')
  const save = page.getByRole('button', { name: 'Guardar mi plan' })
  await expect(page.getByText('Terminas el miércoles 7 de enero')).toBeVisible()
  for (const day of ['Lunes', 'Miércoles', 'Viernes']) await page.getByRole('checkbox', { name: day }).uncheck()
  await expect(page.getByText('Elige al menos un día de estudio.')).toBeVisible()
  await expect(save).toBeDisabled()
  await page.getByRole('checkbox', { name: 'Martes' }).check()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await save.click()
  await expect(page.getByRole('heading', { name: 'Terminas el martes 13 de enero' })).toBeVisible()
  await expect(page.getByText('Martes, 2 h por día. Este plan puede llegar hasta el 5 de abril de 2026; el curso no vence.')).toBeVisible()
  expect(api.plan).toMatchObject({ startDate: '2026-01-05', weekdays: [2], minutesPerDay: 120 })
  await page.getByRole('checkbox', { name: 'Hecho: Caso de ejemplo' }).check()

  // Two weeks later nothing else is done: only the pending blocks move, and the limit stays.
  await page.clock.setFixedTime(new Date('2026-01-21T15:00:00'))
  await page.reload()
  await expect(page.getByText(/Tienes 4 bloques atrasados/)).toBeVisible()
  await page.getByRole('button', { name: 'Reacomodar lo pendiente' }).click()
  await expect(page.getByLabel('Empiezo el')).toBeHidden()
  await save.click()
  await expect(page.getByText(/bloques atrasados/)).toBeHidden()
  expect(api.plan?.limitDate).toBe('2026-04-05')
  expect(api.plan?.days[0]).toEqual({ date: '2026-01-06', blockIds: ['s1-b'] })
  expect(api.plan?.days[1].date).toBe('2026-01-27')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

  // When the pending blocks no longer fit, the plan is not saved and the site says what would fit.
  await page.clock.setFixedTime(new Date('2026-04-01T15:00:00'))
  await page.reload()
  await page.getByRole('button', { name: 'Reacomodar lo pendiente' }).click()
  await expect(page.getByText(/no alcanzas a terminar antes del 5 de abril de 2026/)).toBeVisible()
  await expect(save).toBeDisabled()
  await page.getByRole('button', { name: /^Sumar/ }).click()
  await expect(save).toBeEnabled()

  // Three months are a reference: once they are over the person can make another plan.
  await page.clock.setFixedTime(new Date('2026-05-04T15:00:00'))
  await page.reload()
  await expect(page.getByText(/el curso no vence. Sigue con lo pendiente/)).toBeVisible()
  await page.getByRole('button', { name: 'Armar un plan nuevo' }).click()
  await expect(page.getByRole('textbox', { name: 'Empiezo el' })).toHaveValue('2026-05-04')
  await save.click()
  await expect(page.getByText(/Este plan puede llegar hasta el 4 de agosto de 2026/)).toBeVisible()
})

test('a case opens on screen in steps, and practice opens only its assigned questions', async ({ page }) => {
  await fakeCoursesApi(page, { enrolled: true, plans: true })
  await openEnrolled(page, '/#/campus/pmp-201')
  await page.getByRole('link', { name: 'Caso de ejemplo' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Caso de ejemplo' })).toBeVisible()
  await expect(page.getByText('Respuesta inventada.')).toBeHidden()
  await page.getByRole('button', { name: 'Seguir' }).click()
  await expect(page.getByText('Respuesta inventada.')).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByRole('button', { name: 'Marcar como hecho' }).click()
  await expect(page.getByText('Bloque hecho.')).toBeVisible()

  await page.getByRole('link', { name: 'Sigue con: Preguntas de ejemplo' }).click()
  await expect(page.getByText('2 preguntas elegidas para esta sesión.', { exact: false })).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByRole('button', { name: 'Empezar la práctica' }).click()
  await expect(page.getByText(/Pregunta 1 de 2/).first()).toBeVisible()
  // The session is still there on the way back.
  await page.goto('/#/campus/pmp-201/bloque/s1-c')
  await page.getByRole('link', { name: 'Continuar la práctica' }).click()
  await page.getByRole('button', { name: /Finalizar/ }).first().click()
  const confirm = page.getByRole('button', { name: /Finalizar|Confirmar/ })
  if (await confirm.count()) await confirm.last().click()
  await page.getByRole('link', { name: 'Volver al curso' }).click()
  await expect(page.getByText('Tu último resultado: 0 de 2 correctas.')).toBeVisible()
})

test('a course without a bank in this site practices with its own questions', async ({ page }) => {
  await fakeCoursesApi(page, { enrolled: true, plans: true })
  await openEnrolled(page, '/#/campus/capm-101/bloque/p1')
  await expect(page.getByRole('heading', { name: 'Pregunta 1 de 2' })).toBeVisible()
  await page.getByRole('radio', { name: 'Cinco' }).check()
  await expect(page.getByText('Explicación inventada.')).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  // It goes on where it was left.
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Pregunta 2 de 2' })).toBeVisible()
  await page.getByRole('checkbox', { name: 'Dos' }).check()
  await page.getByRole('checkbox', { name: 'Seis' }).check()
  await page.getByRole('button', { name: 'Comprobar respuesta' }).click()
  await expect(page.getByText('Correcto', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Ver resultado' }).click()
  await expect(page.getByRole('heading', { name: 'Acertaste 1 de 2' })).toBeFocused()
  await expect(page.getByText('¿Cuánto es dos más dos?')).toBeVisible()
  await expect(page.getByText('¿Qué números son pares?')).toBeHidden()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByRole('button', { name: 'Marcar como hecho' }).click()
  await expect(page.getByText('Bloque hecho.')).toBeVisible()
  await page.getByRole('button', { name: 'Repetir la práctica' }).click()
  await expect(page.getByRole('heading', { name: 'Pregunta 1 de 2' })).toBeFocused()
})

test('the panel of the practice tests says until when they are open', async ({ page }) => {
  await fakeCoursesApi(page, { enrolled: true })
  await openEnrolled(page, '/#/mi-espacio')
  await openSection(page, 'Pruebas de práctica')
  await expect(page.getByText('Disponibles hasta el 24 de diciembre de 2027')).toBeVisible()
  await page.getByRole('link', { name: 'Ver panel de PMP 2026' }).click()
  await expect(page.getByText('Disponibles hasta el 24 de diciembre de 2027.')).toBeVisible()
})

test('a full class shows a topic per screen, its figures and the answer when asked', async ({ page }) => {
  const api = await fakeCoursesApi(page, { enrolled: true, plans: true, fullClass: true })
  await openEnrolled(page, '/#/campus/pmp-201')
  await expect(page.getByRole('link', { name: 'Cuestionario de cierre' })).toBeVisible()
  await page.goto('/#/campus/pmp-201/leccion/l2')
  await expect(page.getByText('Tema 1 de 3')).toBeVisible()
  await page.getByRole('button', { name: 'Primer tema' }).click()
  await expect(page.getByText('Tema 2 de 3')).toBeVisible()
  // The reference to the official guide has its own box; a definition is still a quote.
  await expect(page.getByRole('complementary', { name: 'En el PMBOK 8' }).getByRole('listitem')).toHaveText('Tema inventado: La Guía, sección 0.0, p. 0')
  await expect(page.getByRole('blockquote')).toHaveText(/Definición. Ejemplo/)
  const figure = page.getByRole('img', { name: 'Figura 2.1. Dibujo' })
  await expect(figure).toBeVisible()
  expect(await figure.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  expect(api.calls.find((c) => c.path.endsWith('/figures/figura-1.svg'))?.auth).toBe('Bearer test-token')
  await page.getByRole('button', { name: 'Ampliar figura' }).click()
  const zoom = page.getByRole('dialog', { name: 'Figura 2.1. Dibujo' })
  const width = async () => (await zoom.getByRole('img').boundingBox())?.width ?? 0
  const before = await width()
  await zoom.getByRole('button', { name: 'Acercar' }).click()
  expect(await width()).toBeGreaterThan(before)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.keyboard.press('Escape')
  await expect(zoom).toBeHidden()
  await expect(page.getByRole('button', { name: 'Ampliar figura' })).toBeFocused()
  await expect(page.getByText('Respuesta inventada.')).toBeHidden()
  await page.getByText('Ver la pauta').click()
  await expect(page.getByText('Respuesta inventada.')).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByRole('button', { name: 'Siguiente tema' }).click()
  // The plan goes on with the mock exam; the quizzes that it leaves out come first.
  await expect(page.getByRole('link', { name: 'Sigue con: Cuestionario de ejemplo' })).toBeVisible()
})

test('a class is heard where its narration belongs, and only when asked', async ({ page }) => {
  const file = '/api/campus/courses/pmp-201/audio/audio-1'
  const api = await fakeCoursesApi(page, { enrolled: true, fullClass: true, broken: [file] })
  await openEnrolled(page, '/#/campus/pmp-201')
  await expect(page.getByRole('link', { name: 'Cuestionario de cierre' })).toBeVisible()
  await page.goto('/#/campus/pmp-201/leccion/l2')
  await expect(page.getByText('Tema 1 de 3')).toBeVisible()
  await expect(page.getByRole('group', { name: /^Audio/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Primer tema' }).click()
  const player = page.getByRole('group', { name: 'Audio: Audio inventado' })
  await expect(player).toContainText('1 min 1 s, voz generada con IA')
  await expect(page.getByRole('heading', { name: 'Parte narrada' }).locator('+ [role=group]')).toHaveCount(1)
  expect(api.calls.some((c) => c.path === file)).toBe(false)
  await player.getByRole('button', { name: 'Escuchar' }).click()
  await expect(player.getByRole('alert')).toHaveText('No se pudo cargar el audio. Puedes seguir leyendo la clase.')
  api.broken = []
  await player.getByRole('button', { name: 'Reintentar' }).click()
  const audio = player.locator('audio')
  await expect(audio).toBeVisible()
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.duration)).toBeCloseTo(1, 1)
  expect(api.calls.find((c) => c.path === file)?.auth).toBe('Bearer test-token')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('practice tests that are over do not close the course', async ({ page }) => {
  await fakeCoursesApi(page, { enrolled: true, plans: true, practiceOver: true })
  await openEnrolled(page, '/#/mi-espacio')
  await openSection(page, 'Mis cursos')
  await expect(page.getByText('Disponible para siempre')).toBeVisible()
  await openSection(page, 'Pruebas de práctica')
  await expect(page.getByText('Vencieron el 24 de diciembre de 2025')).toBeVisible()
  await page.goto('/#/campus/pmp-201')
  await expect(page.getByText(/Tus pruebas de práctica PMP 2026 vencieron el 24 de diciembre de 2025/)).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByRole('link', { name: '1. Lección de ejemplo' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Lección de ejemplo' })).toBeVisible()
  // The assigned practice explains it, and can still be ticked.
  await page.goto('/#/campus/pmp-201/bloque/s1-c')
  await expect(page.getByText(/El curso sigue disponible/)).toBeVisible()
  await page.getByRole('button', { name: 'Marcar como hecho' }).click()
  await expect(page.getByText('Bloque hecho.')).toBeVisible()
  await page.goto('/#/panel/pmp-2026')
  await expect(page.getByRole('link', { name: 'Ir al curso' })).toHaveAttribute('href', '#/campus/pmp-201')
  await page.getByRole('link', { name: 'Ver las pruebas de PMP 2026' }).click()
  await expect(page.getByText(/venció el 24 de diciembre de 2025. Puedes renovarlo/)).toBeVisible()
})

test('on a phone the contents of the course unfold above the class', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await fakeCoursesApi(page, { enrolled: true })
  await openEnrolled(page, '/#/campus/pmp-201/leccion/l1')
  const next = page.getByRole('link', { name: '2. Segunda lección' })
  await expect(next).toBeHidden()
  await page.getByText('Contenido del curso').click()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await next.click()
  await expect(page.getByRole('heading', { level: 1, name: 'Segunda lección' })).toBeVisible()
  await expect(next).toBeHidden()
})

test('mock exam: saves answers, recovers a failed save, grades on the server', async ({ page }) => {
  const api = await fakeCoursesApi(page, { enrolled: true, failNextAnswer: true })
  await openEnrolled(page, '/#/campus/pmp-201/evaluacion/final')
  await page.getByRole('button', { name: 'Comenzar' }).click()
  await page.getByLabel('Cuatro').check()
  await expect(page.getByRole('alert')).toContainText('No se pudo guardar')
  await page.getByRole('button', { name: 'Siguiente' }).click()
  await page.getByLabel('Dos').check()
  await page.getByLabel('Seis').check()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.getByRole('button', { name: 'Entregar' }).click()
  await page.getByRole('button', { name: 'Sí, entregar' }).click()
  await expect(page.getByText('100 %', { exact: true })).toBeVisible()
  expect(api.calls.filter((c) => c.path.endsWith('/submit'))).toHaveLength(1)
  await page.getByRole('link', { name: 'Ver certificado' }).click()
  await expect(page.getByRole('heading', { name: 'Persona Ejemplo' })).toBeVisible()
  await expect(page.getByText(/36 horas/)).toHaveCount(0)
})

test('mock exam: is handed in when the time is over', async ({ page }) => {
  await fakeCoursesApi(page, { enrolled: true, timeLimit: 3 })
  await openEnrolled(page, '/#/campus/pmp-201/evaluacion/final')
  await page.getByRole('button', { name: 'Comenzar' }).click()
  await page.getByLabel('Cuatro').check()
  await expect(page.getByRole('heading', { name: /Resultado/ })).toBeVisible({ timeout: 8000 })
  await expect(page.getByText('50 %', { exact: true })).toBeVisible()
})

for (const scheme of ['light', 'dark'] as const) test(`accessibility (axe, ${scheme} theme) and no horizontal scroll at 375px`, async ({ page }) => {
  await fakeCoursesApi(page, { enrolled: true })
  await page.setViewportSize({ width: 375, height: 800 })
  await openEnrolled(page, '/#/cursos')
  await page.emulateMedia({ colorScheme: scheme })
  for (const route of ['cursos', 'cursos/pmp-201', 'cursos/saa-101', 'certificaciones/clf-c02', 'contacto', 'ingresar', ...SECTIONS.map((s) => `mi-espacio/${s}`), 'campus/pmp-201', 'campus/pmp-201/leccion/l1', 'campus/pmp-201/evaluacion/final', 'compra/resultado?estado=aborted', 'certificado/PLA-1']) {
    await page.goto(`/#/${route}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByText(/^(Cargando|Buscando)/)).toHaveCount(0)
    if (route.endsWith('final')) await page.getByRole('button', { name: 'Comenzar' }).click()
    expect((await new AxeBuilder({ page }).analyze()).violations, `${scheme} ${route}`).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), route).toBe(true)
  }
})

test('PMP announces its practice bank apart from the simulator', async ({ page }) => {
  await fakeCoursesApi(page)
  for (const route of ['', 'cursos', 'cursos/pmp-201', 'certificaciones/pmp-2026']) {
    await page.goto(`/#/${route}`)
    await expect(page.getByText('Más de 900 preguntas para practicar', { exact: true }), route).toBeVisible()
    if (route !== 'certificaciones/pmp-2026') await expect(page.getByText('5 semanas, 3 sesiones por semana').first(), route).toBeVisible()
    await expect(page.getByText(/imulador de 180 preguntas/).first(), route).toBeVisible()
  }
})

const order = (n: number, extra: Partial<Order>): Order => ({
  orderId: `o${n}`, buyOrder: `ORDEN-${n}`, productId: 'p', courseId: '', totalClp: 14990, status: 'PAID', createdAt: '2026-12-20T15:00:00Z', ...extra,
})

test('the private page sums up what comes next, results, certificates and purchases', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-12-01T15:00:00Z'))
  const plan = { startDate: '2027-11-29', limitDate: '2028-02-28', weekdays: [1, 3], minutesPerDay: 120, days: [{ date: '2027-11-29', blockIds: ['s1-a', 's1-b'] }, { date: '2027-12-01', blockIds: ['s1-c', 's1-d'] }, { date: '2027-12-06', blockIds: ['l2', 'final'] }] }
  await fakeCoursesApi(page, {
    enrolled: true, plans: true, plan, certified: true,
    orders: [
      order(1, { courseId: 'pmp-201', totalClp: 79990 }),
      order(2, { certificationId: 'clf-c02', status: 'FAILED', createdAt: '2026-12-21T15:00:00Z' }),
      order(3, { certificationId: 'saa-c03', status: 'PENDING', createdAt: '2027-12-01T14:00:00Z' }),
    ],
  })
  await openEnrolled(page, '/#/mi-espacio')
  await expect(page.getByRole('heading', { level: 1, name: 'Mi espacio' })).toBeVisible()
  await expect(page.getByText('Hola, Persona Ejemplo.')).toBeVisible()

  const notices = page.getByRole('region', { name: 'Importante' })
  await expect(notices.getByText(/Tus pruebas de PMP 2026 vencen el 24 de diciembre de 2027/)).toBeVisible()
  await expect(notices.getByText(/Tu inscripción en Pruebas de práctica SAA-C03 sigue sin confirmar/)).toBeVisible()

  await expect(page.getByText('Estaba en tu plan para el lunes 29 de noviembre')).toBeVisible()
  await expect(page.getByRole('link', { name: /^Empezar/ })).toHaveAttribute('href', '#/campus/pmp-201/leccion/l1')
  const glance = page.getByRole('region', { name: 'De un vistazo' })
  await expect(glance.getByRole('link', { name: /^Pruebas de práctica 1 disponible/ })).toBeVisible()
  await expect(glance.getByRole('link', { name: /^Mis inscripciones Sin confirmar Pruebas de práctica SAA-C03/ })).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

  await openSection(page, 'Mis cursos')
  await expect(page.getByText(/Tienes 2 bloques atrasados/)).toBeVisible()

  await openSection(page, 'Mis calificaciones')
  await expect(page.getByText('Tema de ejemplo')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Cuestionario de ejemplo' })).toHaveAttribute('href', '#/campus/pmp-201/evaluacion/m1-practica')

  await openSection(page, 'Mis certificados')
  await expect(page.getByRole('link', { name: /Ver certificado de Preparación/ })).toHaveAttribute('href', '#/certificado/PLA-1')

  await openSection(page, 'Mis inscripciones')
  const rows = page.getByRole('main').getByRole('listitem').filter({ hasText: 'Orden ' })
  await expect(rows.nth(0)).toContainText(/Pruebas de práctica SAA-C03.*Sin confirmar/)
  await expect(rows.nth(1)).toContainText(/Pruebas de práctica CLF-C02.*Rechazado/)
  await expect(rows.nth(2)).toContainText(/ORDEN-1.*Pagado.*79\.990/)
  await expect(page.getByText(/simulados: no se cobró dinero/)).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

  await openSection(page, 'Mi cuenta')
  await expect(page.getByRole('region', { name: 'Mis datos' })).toContainText('persona@example.com')
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1, name: 'Mis inscripciones' })).toBeVisible()
})

test('on a phone the menu of the private area says where you are and unfolds', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await fakeCoursesApi(page, { enrolled: true, orders: [order(1, { courseId: 'pmp-201' })] })
  await openEnrolled(page, '/#/mi-espacio')
  await expect(spaceMenu(page)).toBeHidden()
  await page.getByRole('button', { name: 'Menú: Resumen' }).click()
  await expect(spaceMenu(page).getByRole('link', { name: 'Resumen' })).toHaveAttribute('aria-current', 'page')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await spaceMenu(page).getByRole('link', { name: 'Mis cursos' }).focus()
  await page.keyboard.press('Escape')
  await expect(spaceMenu(page)).toBeHidden()
  await expect(page.getByRole('button', { name: 'Menú: Resumen' })).toBeFocused()
  await page.keyboard.press('Enter')
  await openSection(page, 'Mis inscripciones')
  await expect(spaceMenu(page)).toBeHidden()
  await expect(page.getByRole('button', { name: 'Menú: Mis inscripciones' })).toHaveAttribute('aria-expanded', 'false')
})

test('old and unknown addresses of the private area still lead somewhere', async ({ page }) => {
  await fakeCoursesApi(page, { enrolled: true })
  await openEnrolled(page, '/#/campus')
  await expect(page).toHaveURL(/#\/mi-espacio$/)
  await page.goto('/#/calificaciones')
  await expect(page).toHaveURL(/#\/mi-espacio\/calificaciones$/)
  await page.goto('/#/mi-espacio/no-existe')
  await expect(page).toHaveURL(/#\/mi-espacio$/)
})

test('a part of the private area that fails does not hide the rest', async ({ page }) => {
  const api = await fakeCoursesApi(page, { enrolled: true, orders: [order(1, { courseId: 'pmp-201' })], broken: ['/api/me/grades', '/api/campus/courses/pmp-201'] })
  await openEnrolled(page, '/#/mi-espacio')
  await expect(page.getByRole('link', { name: /^Mis calificaciones Sin datos/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Ver el curso/ })).toHaveAttribute('href', '#/campus/pmp-201')
  await openSection(page, 'Mis inscripciones')
  await expect(page.getByText(/Orden ORDEN-1/)).toBeVisible()
  await openSection(page, 'Mis calificaciones')
  api.broken = ['/api/me']
  await page.getByRole('button', { name: 'Reintentar' }).click()
  await expect(page.getByRole('row', { name: /Simulacro de ejemplo/ })).toBeVisible()
  await page.reload()
  await openSection(page, 'Mis inscripciones')
  await expect(page.getByRole('alert')).toHaveCount(1)
})

test('the brochure shows where the official guide covers the course', async ({ page }) => {
  await fakeCoursesApi(page)
  await page.goto('/#/cursos/pmp-201')
  const guide = page.getByRole('region', { name: 'Sabes dónde profundizar en el PMBOK 8' })
  await expect(guide).toContainText('2 referencias')
  await expect(page.getByText(/Contenido revisado en diciembre de 2026.*vigente desde julio de 2026/)).toBeVisible()
  await expect(guide.getByRole('listitem')).toHaveText(['Tema inventado: El Estándar, sección 0.0, p. 7'])
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('the catalog of the home page is filtered by area and fits a phone', async ({ page }) => {
  await fakeCoursesApi(page)
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/')
  const filters = page.getByRole('group', { name: 'Filtrar cursos por área' })
  const cards = page.getByRole('link', { name: /^Ver curso/ })
  await expect(cards).toHaveCount(9)
  await filters.getByRole('button', { name: 'Inteligencia artificial' }).click()
  await expect(cards).toHaveCount(3)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.getByRole('navigation', { name: 'Áreas' }).getByRole('link', { name: /Nube de AWS/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Cursos' })).toBeVisible()
  await expect(filters.getByRole('button', { name: 'Nube de AWS' })).toHaveAttribute('aria-pressed', 'true')
  await expect(cards).toHaveCount(3)
})
