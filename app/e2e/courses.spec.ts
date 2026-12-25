import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { fakeCoursesApi } from './courses-api'
import { openFromNav } from './helpers'

const signIn = async (page: Page) => {
  await page.getByLabel('Nombre').fill('Persona Ejemplo')
  await page.getByLabel('Correo electrónico').fill('persona@example.com')
  await page.getByRole('button', { name: 'Ingresar' }).click()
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
  await page.getByRole('button', { name: 'Comprar curso' }).click()
  await expect(page.getByText('Tu compra quedó confirmada')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Simulacro con reloj' })).toHaveAttribute('href', '#/simulacro?cert=pmp-2026')
  expect(api.calls.find((c) => c.path === '/api/checkout')?.body).toEqual({ productId: 'prod-pmp-201', clientAmount: 79990 })
})

test('the menu grows with the purchase, only with what was paid', async ({ page }) => {
  const api = await fakeCoursesApi(page)
  await openEnrolled(page, '/#/campus')
  const nav = page.getByRole('navigation', { name: 'Principal' })
  await expect(page.getByText(/Todavía no tienes compras/)).toBeVisible()
  await expect(nav.getByRole('button')).toHaveCount(0)
  api.enrolled = true
  await page.reload()
  await nav.getByRole('button', { name: 'Estudiar' }).click()
  await expect(nav.getByRole('link', { name: 'Curso PMP' })).toBeVisible()
  await expect(nav.getByRole('link', { name: /CAPM|Scrum/ })).toHaveCount(0)
  await openFromNav(page, 'Mis calificaciones')
  await expect(page.getByRole('row', { name: /Simulacro de ejemplo.*82 %.*70 %.*Aprobado/ })).toBeVisible()
  await expect(page.getByRole('row', { name: /Cuestionario de ejemplo.*50 %.*Por mejorar/ })).toBeVisible()
  await page.getByRole('button', { name: 'Cerrar sesión' }).click()
  await expect(nav.getByRole('button')).toHaveCount(0)
})

test('buy only the practice tests, without a course', async ({ page }) => {
  const api = await fakeCoursesApi(page)
  await page.goto('/#/certificaciones/clf-c02')
  await page.getByRole('link', { name: 'Inscribirme' }).click()
  await signIn(page)
  await expect(page.getByText('$14.990')).toBeVisible()
  await page.getByRole('button', { name: 'Comprar pruebas' }).click()
  await expect(page.getByText('Tu compra quedó confirmada. Ya puedes practicar.')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: 'CLF-C02: panel' })).toBeVisible()
  expect(api.calls.find((c) => c.path === '/api/checkout')?.body).toEqual({ productId: 'prod-practica-clf-c02', clientAmount: 14990 })
  await page.goto('/#/panel/pmp-2026')
  await expect(page.getByText(/no tiene acceso vigente a las pruebas de PMP 2026/)).toBeVisible()
  await page.getByRole('link', { name: 'Mis cursos' }).click()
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
  await page.getByRole('button', { name: 'Comprar curso' }).click()
  await expect(page.getByRole('heading', { name: 'El pago fue rechazado' })).toBeVisible()
  // A hand-written success address does not claim a purchase either.
  await page.goto('/#/campus/pmp-201?compra=ok')
  await expect(page.getByRole('heading', { name: 'No tienes acceso a este curso' })).toBeVisible()
  await expect(page.getByText('Tu compra quedó confirmada')).toHaveCount(0)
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
  await expect(session.getByText('0 de 4 · 2 h')).toBeVisible()
  await expect(session.getByRole('link', { name: '1. Lección de ejemplo' })).toHaveAttribute('href', '#/campus/pmp-201/leccion/l1')
  await expect(session.getByRole('link', { name: 'Preguntas de ejemplo' })).toHaveAttribute('href', '#/practica?cert=pmp-2026&domain=people')
  // Only what the API does not record can be ticked, and the tick is saved in the account.
  await expect(session.getByRole('checkbox')).toHaveCount(3)
  await session.getByRole('checkbox', { name: 'Hecho: Ejercicio de ejemplo' }).check()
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
  await expect(page.getByText('Martes, 2 h por día. Tu plan puede llegar hasta el 5 de abril de 2026.')).toBeVisible()
  expect(api.plan).toMatchObject({ startDate: '2026-01-05', weekdays: [2], minutesPerDay: 120 })
  await page.getByRole('checkbox', { name: 'Hecho: Ejercicio de ejemplo' }).check()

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
})

test('mock exam: is handed in when the time is over', async ({ page }) => {
  await fakeCoursesApi(page, { enrolled: true, timeLimit: 3 })
  await openEnrolled(page, '/#/campus/pmp-201/evaluacion/final')
  await page.getByRole('button', { name: 'Comenzar' }).click()
  await page.getByLabel('Cuatro').check()
  await expect(page.getByRole('heading', { name: /Resultado/ })).toBeVisible({ timeout: 8000 })
  await expect(page.getByText('50 %', { exact: true })).toBeVisible()
})

test('accessibility (axe, both themes) and no horizontal scroll at 375px', async ({ page }) => {
  await fakeCoursesApi(page, { enrolled: true })
  await page.setViewportSize({ width: 375, height: 800 })
  await openEnrolled(page, '/#/cursos')
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme })
    for (const route of ['cursos', 'cursos/pmp-201', 'certificaciones/clf-c02', 'contacto', 'calificaciones', 'ingresar', 'campus', 'campus/pmp-201', 'campus/pmp-201/leccion/l1', 'campus/pmp-201/evaluacion/final', 'compra/resultado?estado=aborted', 'certificado/PLA-1']) {
      await page.goto(`/#/${route}`)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.getByText(/^(Cargando|Buscando)/)).toHaveCount(0)
      if (route.endsWith('final')) await page.getByRole('button', { name: 'Comenzar' }).click()
      expect((await new AxeBuilder({ page }).analyze()).violations, `${scheme} ${route}`).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), route).toBe(true)
    }
  }
})

test('PMP announces its practice bank apart from the simulator', async ({ page }) => {
  await fakeCoursesApi(page)
  for (const route of ['', 'cursos', 'cursos/pmp-201', 'certificaciones/pmp-2026']) {
    await page.goto(`/#/${route}`)
    await expect(page.getByText('Más de 900 preguntas para practicar', { exact: true }), route).toBeVisible()
    if (route !== 'certificaciones/pmp-2026') await expect(page.getByText('3 meses, 3 sesiones por semana de 2 horas').first(), route).toBeVisible()
    await expect(page.getByText(/imulador de 180 preguntas/).first(), route).toBeVisible()
  }
})
