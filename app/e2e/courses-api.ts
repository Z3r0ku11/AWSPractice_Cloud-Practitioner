import type { Page, Route } from '@playwright/test'
import { sessionBlocks } from '../src/courses/planBlocks'
import { limitOf, replan } from '../src/courses/planSchedule'
import type { Order, PersonalPlan, PlanBlock, StudyPlan } from '../src/courses/types'
import { mockQuestions, type CertId } from './helpers'

/**
 * In-memory stand-in for the courses API, for tests only. Shapes follow the API contract; every text is invented,
 * because this repository is public and lessons and questions are paid content.
 */
export const API = 'http://localhost:4000'
const COURSE = 'pmp-201'
const TOKEN = 'test-token'

const lessons = [
  { lessonId: 'l1', title: '1.1 Lección de ejemplo', estimatedMinutes: 5, body: '# Muestra\n\nTexto **inventado**.\n\n| A | B |\n|---|---|\n| 1 | 2 |', isSample: true,
    pmbok8: [{ topic: 2, name: 'Tema inventado', part: 'estandar', section: '0.0', page: 7 }, { topic: 3, name: 'Otro tema', part: 'guia', section: '0.1' }] },
  { lessonId: 'l2', title: '1.2 Segunda lección', estimatedMinutes: 5, body: '' },
]
const course = {
  courseId: COURSE, title: 'Preparación para el examen PMP', level: 'Avanzado', summary: 's', audience: 'a',
  generalObjective: 'g', durationHours: 36, approvalCriteria: 'c', certificateType: 'Certificado del curso (no oficial)',
  contentNotice: 'Aviso de ejemplo.',
  modules: [{ moduleId: 'm1', title: 'Módulo de ejemplo', summary: '', lessons, practiceAssessmentId: 'm1-practica' }],
}
const block = (blockId: string, kind: PlanBlock['kind'], title: string, minutes: number, extra = {}): PlanBlock => ({ blockId, kind, title, minutes, ...extra })
const studyPlan: StudyPlan = {
  weeks: 2,
  sessionsPerWeek: 1,
  calendar: [
    { week: 1, sessions: [{ kind: 'lesson', lessonId: 'l1', title: 'Sesión de ejemplo', minutes: 120, blocks: [
      block('s1-a', 'lesson', 'Lección de ejemplo', 5, { lessonId: 'l1' }), block('s1-b', 'exercise', 'Caso de ejemplo', 30, { lessonId: 'l1', resourceId: 'r2', content: true, breakAfter: 10 }),
      block('s1-c', 'practice', 'Preguntas de ejemplo', 60, { questionIds: mockQuestions('pmp-2026', 20).slice(3, 5).map((q) => q.questionId) }), block('s1-d', 'review', 'Repaso de ejemplo', 25),
    ] }] },
    { week: 2, sessions: [
      { kind: 'lesson', lessonId: 'l2', title: 'Segunda sesión', minutes: 5 },
      { kind: 'exam', assessmentId: 'final', title: 'Simulacro de ejemplo', minutes: 240 },
    ] },
  ],
}
const config = (assessmentId: string, kind: string, extra = {}) => ({
  assessmentId, kind, title: kind === 'final' ? 'Simulacro de ejemplo' : 'Cuestionario de ejemplo',
  questionCount: 2, timeLimitSeconds: null, passingScore: 0.7, maxAttempts: null, ...extra,
})
const questions = [
  { questionId: 'q1', type: 'single', stem: '¿Cuánto es dos más dos?', right: ['a'], choices: [['a', 'Cuatro'], ['b', 'Cinco']] },
  { questionId: 'q2', type: 'multiple', stem: '¿Qué números son pares?', right: ['a', 'c'], choices: [['a', 'Dos'], ['b', 'Tres'], ['c', 'Seis']] },
]

/** One second of silence, as a WAV that every browser plays. */
function silence(): Buffer {
  const data = Buffer.alloc(8000, 128)
  const head = Buffer.alloc(44)
  head.write('RIFF', 0)
  head.writeUInt32LE(36 + data.length, 4)
  head.write('WAVEfmt ', 8)
  head.writeUInt32LE(16, 16)
  head.writeUInt16LE(1, 20)
  head.writeUInt16LE(1, 22)
  head.writeUInt32LE(8000, 24)
  head.writeUInt32LE(8000, 28)
  head.writeUInt16LE(1, 32)
  head.writeUInt16LE(8, 34)
  head.write('data', 36)
  head.writeUInt32LE(data.length, 40)
  return Buffer.concat([head, data])
}

const FULL_CLASS = '# Clase 2. Segunda lección\n\n## Resultados de aprendizaje\n\nTexto inventado.\n\n---\n\n## 2. Primer tema\n\n> **En el PMBOK 8**\n>\n> - Tema inventado: La Guía, sección 0.0, p. 0\n\n> **Definición. Ejemplo:** texto inventado.\n\n![Figura 2.1. Dibujo](figuras/figura-1.svg)\n\n*Figura 2.1. Dibujo*\n\n---\n\n### Parte narrada\n\nTexto inventado.\n\n### Actividad 1\n\nTarea inventada.\n\n---\n\n**Pauta.** Respuesta inventada.\n\n---\n\n## 3. Segundo tema\n\nFin inventado.'

const allBlocks = studyPlan.calendar.flatMap((w) => w.sessions).flatMap(sessionBlocks)

/** Prices for the tests. The site has none: they come from the API. */
const PRICES: Record<string, [title: string, priceClp: number]> = {
  'pmp-201': ['Preparación para el examen PMP', 19990],
  'capm-101': ['Preparación para el examen CAPM', 14990],
  'sm-101': ['Scrum Master: fundamentos y práctica', 14990],
  'clf-101': ['AWS Cloud Practitioner', 14990],
  'aif-101': ['AWS AI Practitioner', 14990],
  'saa-101': ['AWS Solutions Architect Associate', 14990],
}
const TIERS = [[2, 10], [4, 12]].map(([minCourses, discountPercent]) => ({ minCourses, discountPercent }))
const PACKAGES = [
  { packageId: 'ruta-proyectos', name: 'Ruta Gestión de Proyectos', courseIds: ['capm-101', 'sm-101', 'pmp-201'] },
  { packageId: 'ruta-aws', name: 'Ruta AWS', courseIds: ['clf-101', 'aif-101', 'saa-101'] },
  { packageId: 'todos', name: 'Colección completa', courseIds: Object.keys(PRICES) },
]
const IA = { 'ia-n1': 'IA en la práctica, nivel 1', 'ia-n2': 'IA en la práctica, nivel 2', 'ia-n3': 'IA en la práctica, nivel 3' }
const COURSE_CLP = 9990
/** The launch: one price for every course, and one free of every three. */
const PROMO = { name: 'Lanzamiento', endsAt: '2027-02-03T03:00:00Z', buy: 3, pay: 2 }
const promoQuote = (courseIds: string[]) => ({ courseIds, listClp: courseIds.length * COURSE_CLP, totalClp: (courseIds.length - Math.floor(courseIds.length / 3)) * COURSE_CLP })
/** The rule of the contract: the discount of the scale, down to a price that ends in 90. */
function quoteOf(courseIds: string[]) {
  const listClp = courseIds.reduce((sum, id) => sum + PRICES[id][1], 0)
  const percent = TIERS.filter((t) => t.minCourses <= courseIds.length).at(-1)?.discountPercent ?? 0
  const exact = Math.floor((listClp * (100 - percent)) / 100)
  const scale = Math.floor((exact + 10) / 100) * 100 - 10
  return { courseIds, listClp, totalClp: scale }
}

/** Nothing is bought without this. */
export const acceptTerms = (page: Page) => page.getByRole('checkbox', { name: /no tiene derecho a retracto/ }).check()

export interface FakeApi {
  /** The API has study plans and saves the personal one. */
  plans: boolean
  /** The second lesson is a full class, by topics and with a figure, and the module has two quizzes. */
  fullClass: boolean
  plan: PersonalPlan | null
  enrolled: boolean
  /** The API sells bundles, and the six courses. */
  bundles: boolean
  /** The launch promotion is on: it takes the place of the bundles. */
  promo: boolean
  /** Other courses that the person has. */
  courses: string[]
  /** The price is another one when the person pays. */
  priceChanges: boolean
  /** Certifications whose practice tests were bought on their own. */
  practice: string[]
  /** The tests that came with the course are over. */
  practiceOver: boolean
  payment: 'approved' | 'rejected'
  orders: Order[]
  /** The certificate of the course was issued. */
  certified: boolean
  /** Paths that answer with an error. */
  broken: string[]
  failNextAnswer: boolean
  timeLimit: number | null
  calls: { method: string; path: string; body: unknown; auth: string | undefined }[]
}

export async function fakeCoursesApi(page: Page, init: Partial<FakeApi> = {}): Promise<FakeApi> {
  const api: FakeApi = { plans: false, fullClass: false, plan: null, enrolled: false, bundles: false, promo: false, courses: [], priceChanges: false, practice: [], practiceOver: false, payment: 'approved', orders: [], certified: false, broken: [], failNextAnswer: false, timeLimit: null, calls: [], ...init }
  const answers = new Map<string, { choiceIds: string[]; flagged: boolean }>()
  const completed = new Set<string>()
  const ticked = new Set<string>()
  let submitted = false
  let visited: string | null = null
  let buying = ''
  let bundle: string[] = []
  const owned = () => [...(api.enrolled ? [COURSE] : []), ...api.courses]

  const several = () => api.bundles || api.promo
  const quote = (ids: string[]) => (api.promo ? promoQuote(ids) : quoteOf(ids))

  const attempt = () => {
    const correct = questions.filter((q) => [...(answers.get(q.questionId)?.choiceIds ?? [])].sort().join() === q.right.join()).length
    return {
      attemptId: 'att1', kind: 'final', title: 'Simulacro de ejemplo', status: submitted ? 'SUBMITTED' : 'IN_PROGRESS',
      remainingSeconds: submitted ? null : api.timeLimit, passingScore: 0.7,
      score: submitted ? correct / 2 : null, passed: submitted ? correct === 2 : null,
      byDomain: submitted ? { General: { correct, total: 2 } } : null,
      questions: questions.map((q) => ({
        questionId: q.questionId, type: q.type, stem: q.stem, domain: 'General', answer: answers.get(q.questionId) ?? null,
        choices: q.choices.map(([id, text]) => ({ id, text, ...(submitted ? { correct: q.right.includes(id), rationale: '' } : {}) })),
        ...(submitted ? { explanation: 'Explicación inventada.', reference: 'Lección 1.1' } : {}),
      })),
    }
  }

  await page.route(`${API}/**`, async (route: Route) => {
    const req = route.request()
    const path = new URL(req.url()).pathname
    const method = req.method()
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }
    const json = (body: unknown, status = 200) => route.fulfill({ status, headers, json: body })
    const fail = (status: number, code: string, message: string) => json({ error: { code, message } }, status)
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers })

    // Gateway stand-in: the browser posts token_ws here and comes back to the site.
    if (path === '/api/sim-webpay/pay') {
      const cert = /^prod-practica-(.+)$/.exec(buying)?.[1]
      const approved = api.payment === 'approved'
      if (bundle.length > 0) {
        api.orders.push({ orderId: 'b1', buyOrder: 'ORDEN-B1', productId: '', courseId: '', ...quote(bundle), status: approved ? 'PAID' : 'FAILED', createdAt: '2026-12-28T12:00:00Z' })
        if (approved) {
          api.enrolled ||= bundle.includes(COURSE)
          api.courses.push(...bundle.filter((id) => id !== COURSE))
        }
        const to = approved ? 'mi-espacio/cursos?compra=ok' : `compra/resultado?estado=rejected&paquete=${bundle.join(',')}`
        return route.fulfill({ contentType: 'text/html', body: `<script>location.replace('http://127.0.0.1:4173/#/${to}')</script>` })
      }
      if (approved && cert) api.practice.push(cert)
      else if (approved) api.enrolled = true
      const back = approved
        ? `${cert ? `panel/${cert}` : `campus/${COURSE}`}?compra=ok`
        : `compra/resultado?estado=rejected&${cert ? `certificacion=${cert}` : `curso=${COURSE}`}`
      return route.fulfill({ contentType: 'text/html', body: `<script>location.replace('http://127.0.0.1:4173/#/${back}')</script>` })
    }

    const body = req.postData() ? req.postDataJSON() : null
    const auth = req.headers().authorization
    api.calls.push({ method, path, body, auth })
    const signedIn = auth === `Bearer ${TOKEN}`
    if (path === '/api/catalog') {
      const product = (productId: string, normal: number | undefined, launch = COURSE_CLP) => ({
        productId, active: true,
        ...(signedIn && (api.promo ? { priceClp: launch, afterPromoClp: normal } : { priceClp: normal })),
      })
      return json({
        categories: [],
        courses: [
          { ...course, product: product('prod-pmp-201', several() ? PRICES[COURSE][1] : 79990) },
          ...(several() ? Object.entries(PRICES).slice(1).map(([courseId, [title, price]]) => ({ ...course, courseId, title, modules: [], product: product(`prod-${courseId}`, price) })) : []),
          ...(api.promo ? Object.entries(IA).map(([courseId, title]) => ({ ...course, courseId, title, modules: [], product: product(`prod-${courseId}`, 14990) })) : []),
        ],
        ...(api.promo && { promo: PROMO, bundles: null }),
        ...(api.bundles && {
          bundles: {
            tiers: TIERS,
            packages: PACKAGES.map(({ packageId, name, courseIds }) => {
              const missing = courseIds.filter((id) => !signedIn || !owned().includes(id))
              return { packageId, name, courseIds, ...(signedIn && { offer: missing.length >= 2 ? quoteOf(missing) : null }) }
            }),
          },
        }),
        practice: [
          { certificationId: 'clf-c02', product: product('prod-practica-clf-c02', api.promo ? 9990 : 14990, 4990), ...(api.promo && { questionCount: 65 }) },
          ...(api.promo ? [{ certificationId: 'pmp-2026', product: product('prod-practica-pmp-2026', 9990, 4990), questionCount: 180 }, ...['aif-c01', 'saa-c03'].map((id) => ({ certificationId: id, product: product(`prod-practica-${id}`, id === 'aif-c01' ? undefined : 9990, 4990), questionCount: 65 }))] : []),
        ],
      })
    }
    if (path === '/api/contact') return json({ ok: true })
    if (path === '/api/dev/login') return json({ token: TOKEN, simulated: true })
    if (path === '/api/verify/PLA-1') {
      return json({ found: true, certificateId: 'PLA-1', status: 'VALID', studentName: 'Persona Ejemplo', courseTitle: course.title, hours: 36, approvedAt: '2026-12-24', scope: 'No es una certificación oficial.' })
    }
    if (path.startsWith('/api/verify/')) return json({ found: false })
    if (!signedIn) return fail(401, 'UNAUTHENTICATED', 'Debes iniciar sesión')
    if (api.broken.includes(path)) return fail(500, 'INTERNAL', 'Error de ejemplo')
    if (path === '/api/me') {
      return json({
        user: { userId: 'u1', name: 'Persona Ejemplo', email: 'persona@example.com', roles: ['STUDENT'], createdAt: '2026-12-24T12:00:00Z' },
        enrollments: [],
        orders: api.orders,
        certificates: api.certified ? [{ certificateId: 'PLA-1', courseId: COURSE, courseTitle: course.title, approvedAt: '2026-12-24T12:00:00Z', status: 'VALID' }] : [],
      })
    }
    const receiptOf = /^\/api\/me\/orders\/([^/]+)\/receipt$/.exec(path)
    if (receiptOf) {
      const order = api.orders.find((o) => o.orderId === receiptOf[1] && ['PAID', 'REFUNDED'].includes(o.status))
      if (!order) return fail(404, 'RECEIPT_NOT_FOUND', 'No encontramos ese comprobante')
      if (new URL(req.url()).searchParams.get('formato') === 'html') return route.fulfill({ headers, contentType: 'text/html', body: `<p>${order.buyOrder}</p>` })
      const names = order.courseIds?.map((id) => ({ ...IA, 'pmp-201': PRICES[COURSE][0], 'sm-101': PRICES['sm-101'][0] })[id] ?? id) ?? ['Pruebas de práctica CLF-C02']
      return json({
        orderId: order.orderId, buyOrder: order.buyOrder, status: order.status, paidAt: order.createdAt,
        buyer: { name: 'Persona Ejemplo', email: 'persona@example.com' },
        items: names.map((name) => ({ name, paidClp: order.totalClp / names.length, access: order.courseIds ? 'Para siempre' : 'Hasta el 28 de diciembre de 2027' })),
        listClp: order.listClp ?? order.totalClp, totalClp: order.totalClp,
        payment: { simulated: true, cardLast4: '6623', installments: 0, authorizationCode: '1213' },
        noWithdrawal: { version: '2026-12-28', acceptedAt: order.createdAt, text: 'Esta compra no tiene derecho a retracto.' }, links: {},
      })
    }
    if (path === '/api/me/access') {
      return json({
        courses: owned().map((courseId) => ({ courseId, title: PRICES[courseId]?.[0] ?? courseId, expiresAt: null })),
        practice: [...api.practice, ...(api.enrolled && !api.practiceOver ? ['pmp-2026'] : [])].map((certificationId) => ({ certificationId, expiresAt: '2027-12-24T12:00:00Z' })),
        expiredPractice: api.practiceOver ? [{ certificationId: 'pmp-2026', expiresAt: '2025-12-24T12:00:00Z' }] : [],
      })
    }
    if (path === '/api/me/grades') {
      const grade = { courseId: COURSE, courseTitle: course.title, passingScore: 0.7, submittedAt: '2026-12-25T12:00:00.000Z' }
      return json({
        grades: api.enrolled
          ? [
              { ...grade, attemptId: 'g2', assessmentId: 'final', title: 'Simulacro de ejemplo', kind: 'final', score: 0.82, passed: true },
              { ...grade, attemptId: 'g1', assessmentId: 'm1-practica', title: 'Cuestionario de ejemplo', kind: 'practice', score: 0.5, passed: false, byDomain: { 'Tema de ejemplo': { correct: 1, total: 2 } } },
            ]
          : [],
      })
    }
    if (path.startsWith('/api/practice/')) {
      const certId = path.split('/')[3]
      if (!api.practice.includes(certId) && !(api.enrolled && !api.practiceOver && certId === 'pmp-2026')) return fail(403, 'NO_ACCESS', 'No tienes acceso vigente a estas pruebas de práctica')
      const questions = mockQuestions(certId as CertId, 20)
      return json({ certificationId: certId, contentVersion: '1.0.0', bankId: `${certId}-es-1.0.0`, bankVersion: '1.0.0', language: 'es', lifecycle: 'ACTIVE', count: questions.length, questions })
    }
    if (path === '/api/bundles/quote') return json(quote((new URL(req.url()).searchParams.get('courses') ?? '').split(',')))
    if (path === '/api/checkout' && !(body as { noWithdrawal?: { accepted: boolean } }).noWithdrawal?.accepted) return fail(422, 'WITHDRAWAL_NOT_ACCEPTED', 'Falta aceptar las condiciones')
    if (path === '/api/checkout' && (body as { courseIds?: string[] }).courseIds) {
      bundle = (body as { courseIds: string[] }).courseIds
      if (api.priceChanges) {
        api.priceChanges = false
        return fail(409, 'PRICE_CHANGED', 'El precio cambió. No se cobró nada. Revisa el nuevo total.')
      }
      return json({ kind: 'redirect', orderId: 'b1', url: `${API}/api/sim-webpay/pay`, token: 'SIM1', simulated: true })
    }
    if (path === '/api/checkout') {
      buying = (body as { productId: string }).productId
      return api.enrolled
        ? fail(409, 'ALREADY_ENROLLED', 'Ya tienes este curso')
        : json({ kind: 'redirect', orderId: 'o1', url: `${API}/api/sim-webpay/pay`, token: 'SIM1', simulated: true })
    }
    const progress = { total: 2, completed: completed.size, ratio: completed.size / 2, completedIds: [...completed], lastLessonId: visited }
    if (path === '/api/campus/dashboard') {
      return json({ courses: owned().map((courseId) => ({ courseId, title: PRICES[courseId]?.[0] ?? courseId, enrollment: { expiresAt: null, daysLeft: null, expiringSoon: false }, progress, continue: null, certificateId: null })) })
    }
    if (!api.enrolled) return fail(403, 'NO_ACCESS', 'No tienes una matrícula vigente en este curso')
    // A course without a question bank in the site: its practice questions come with the block.
    if (path === '/api/campus/courses/capm-101') {
      const capmPlan: StudyPlan = { weeks: 1, sessionsPerWeek: 1, calendar: [{ week: 1, sessions: [{ kind: 'lesson', title: 'Sesión de ejemplo', minutes: 15, blocks: [block('p1', 'practice', 'Práctica de ejemplo', 15, { questionIds: ['q1', 'q2'] })] }] }] }
      return json({ course: { ...course, courseId: 'capm-101', modules: [], studyPlan: capmPlan }, tickedBlockIds: [...ticked], enrollment: { expiresAt: null }, progress, resources: [], assessments: [] })
    }
    if (path === '/api/campus/courses/capm-101/blocks/p1') {
      return json({ questions: questions.map((q) => ({ questionId: q.questionId, type: q.type, stem: q.stem, domain: 'General', answer: null, explanation: 'Explicación inventada.', choices: q.choices.map(([id, text]) => ({ id, text, correct: q.right.includes(id) })) })) })
    }
    const base = `/api/campus/courses/${COURSE}`
    if (path === base) {
      return json({ course: { ...course, ...(api.plans ? { studyPlan } : {}), modules: course.modules.map((m) => ({ ...m, ...(api.fullClass ? { practiceAssessmentIds: ['m1-practica', 'cierre'] } : {}) })) }, ...(api.plans ? { personalPlan: api.plan, tickedBlockIds: [...ticked] } : {}), enrollment: { expiresAt: null }, progress, resources: [{ resourceId: 'r1', title: 'Planilla de ejemplo', format: 'Excel', downloadName: 'planilla-ejemplo.xlsx', lessonIds: ['l2'] }, { resourceId: 'r2', title: 'Glosario de ejemplo', format: 'PDF', downloadName: 'glosario.pdf' }], assessments: [config('m1-practica', 'practice'), ...(api.fullClass ? [config('cierre', 'practice', { title: 'Cuestionario de cierre' })] : []), config('final', 'final')] })
    }
    if (path === `${base}/plan`) {
      const { startDate, from, weekdays, minutesPerDay } = body as { startDate: string; from: string; weekdays: number[]; minutesPerDay: number }
      const limitDate = limitOf(startDate)
      const done = new Set([...ticked, 'final', ...allBlocks.filter((b) => b.kind === 'lesson' && b.lessonId && completed.has(b.lessonId)).map((b) => b.blockId)])
      const days = replan(api.plan?.days ?? [], allBlocks, done, { weekdays, minutesPerDay }, from, limitDate)
      if (!days) return fail(422, 'PLAN_TOO_LONG', 'El plan supera los 3 meses')
      api.plan = { startDate, limitDate, weekdays, minutesPerDay, days }
      return json(api.plan)
    }
    if (path === `${base}/blocks/s1-b`) return json({ body: 'Situación inventada.\n\n---\n\n**Pauta.** Respuesta inventada.' })
    const tick = /\/plan\/blocks\/([^/]+)$/.exec(path)
    if (tick) {
      if ((body as { done: boolean }).done) ticked.add(tick[1])
      else ticked.delete(tick[1])
      return json({ tickedBlockIds: [...ticked] })
    }
    if (path === `${base}/figures/figura-1.svg`) return route.fulfill({ headers, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 100"><rect width="720" height="100" fill="#fff"/><text x="20" y="50">Figura inventada</text></svg>' })
    if (path === `${base}/resources/r1`) return route.fulfill({ headers, contentType: 'application/octet-stream', body: 'x' })
    if (path === `${base}/audio/audio-1`) return route.fulfill({ headers, contentType: 'audio/mpeg', body: silence() })
    const lesson = /\/lessons\/([^/]+)(\/activity)?$/.exec(path)
    if (lesson?.[2]) {
      visited = lesson[1]
      if ((body as { reachedEnd: boolean }).reachedEnd) completed.add(lesson[1])
      return json({ completed: completed.has(lesson[1]) })
    }
    if (lesson) {
      const l = lessons.find((x) => x.lessonId === lesson[1])!
      return json({ courseId: COURSE, module: { moduleId: 'm1', title: 'Módulo de ejemplo' }, lesson: { ...l, body: api.fullClass ? FULL_CLASS : l.body || 'Contenido inventado de la segunda lección.\n\n---\n\n## Segundo paso\n\nMás texto inventado.\n\n---\n\n## Tercer paso\n\nFin inventado.' }, ...(api.fullClass ? { audio: [{ audioId: 'audio-1', title: 'Audio inventado', section: 'Parte narrada', seconds: 61 }] } : {}) })
    }
    if (path.endsWith('/eligibility')) return json({ config: config('final', 'final', { timeLimitSeconds: api.timeLimit }), attemptsUsed: 0, openAttemptId: null, canStart: true, reasons: [], availableAt: null, progress: 0 })
    if (path.endsWith('/attempts')) return json(attempt(), 201)
    if (path.endsWith('/answers')) {
      if (api.failNextAnswer) {
        api.failNextAnswer = false
        return fail(500, 'INTERNAL', 'Error')
      }
      const { questionId, ...answer } = body as { questionId: string; choiceIds: string[]; flagged: boolean }
      answers.set(questionId, answer)
      return json({ saved: true, savedAt: '' })
    }
    if (path.endsWith('/submit')) {
      submitted = true
      return json({ ...attempt(), certificateId: attempt().passed ? 'PLA-1' : null })
    }
    return fail(404, 'NOT_FOUND', 'No existe')
  })
  return api
}
