import type { Page, Route } from '@playwright/test'

/**
 * In-memory stand-in for the courses API, for tests only. Shapes follow the API contract; every text is invented,
 * because this repository is public and lessons and questions are paid content.
 */
export const API = 'http://localhost:4000'
const COURSE = 'pmp-201'
const TOKEN = 'test-token'

const lessons = [
  { lessonId: 'l1', title: '1.1 Lección de ejemplo', estimatedMinutes: 5, body: '# Muestra\n\nTexto **inventado**.\n\n| A | B |\n|---|---|\n| 1 | 2 |', isSample: true },
  { lessonId: 'l2', title: '1.2 Segunda lección', estimatedMinutes: 5, body: '' },
]
const course = {
  courseId: COURSE, title: 'Preparación para el examen PMP', level: 'Avanzado', summary: 's', audience: 'a',
  generalObjective: 'g', durationHours: 36, approvalCriteria: 'c', certificateType: 'Certificado del curso (no oficial)',
  accessDays: 365, contentNotice: 'Aviso de ejemplo.',
  modules: [{ moduleId: 'm1', title: 'Módulo de ejemplo', summary: '', lessons, practiceAssessmentId: 'm1-practica' }],
}
const config = (assessmentId: string, kind: string, extra = {}) => ({
  assessmentId, kind, title: kind === 'final' ? 'Simulacro de ejemplo' : 'Cuestionario de ejemplo',
  questionCount: 2, timeLimitSeconds: null, passingScore: 0.7, maxAttempts: null, ...extra,
})
const questions = [
  { questionId: 'q1', type: 'single', stem: '¿Cuánto es dos más dos?', right: ['a'], choices: [['a', 'Cuatro'], ['b', 'Cinco']] },
  { questionId: 'q2', type: 'multiple', stem: '¿Qué números son pares?', right: ['a', 'c'], choices: [['a', 'Dos'], ['b', 'Tres'], ['c', 'Seis']] },
]

export interface FakeApi {
  enrolled: boolean
  payment: 'approved' | 'rejected'
  failNextAnswer: boolean
  timeLimit: number | null
  calls: { method: string; path: string; body: unknown; auth: string | undefined }[]
}

export async function fakeCoursesApi(page: Page, init: Partial<FakeApi> = {}): Promise<FakeApi> {
  const api: FakeApi = { enrolled: false, payment: 'approved', failNextAnswer: false, timeLimit: null, calls: [], ...init }
  const answers = new Map<string, { choiceIds: string[]; flagged: boolean }>()
  const completed = new Set<string>()
  let submitted = false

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
      if (api.payment === 'approved') api.enrolled = true
      const back = api.payment === 'approved' ? `campus/${COURSE}?compra=ok` : `compra/resultado?estado=rejected&curso=${COURSE}`
      return route.fulfill({ contentType: 'text/html', body: `<script>location.replace('http://127.0.0.1:4173/#/${back}')</script>` })
    }

    const body = req.postData() ? req.postDataJSON() : null
    const auth = req.headers().authorization
    api.calls.push({ method, path, body, auth })
    if (path === '/api/catalog') return json({ categories: [], courses: [{ ...course, product: { productId: 'prod-pmp-201', priceClp: 79990, active: true } }] })
    if (path === '/api/dev/login') return json({ token: TOKEN, simulated: true })
    if (path === '/api/verify/PLA-1') {
      return json({ found: true, certificateId: 'PLA-1', status: 'VALID', studentName: 'Persona Ejemplo', courseTitle: course.title, hours: 36, approvedAt: '2026-12-24', scope: 'No es una certificación oficial.' })
    }
    if (path.startsWith('/api/verify/')) return json({ found: false })
    if (auth !== `Bearer ${TOKEN}`) return fail(401, 'UNAUTHENTICATED', 'Debes iniciar sesión')
    if (path === '/api/checkout') {
      return api.enrolled
        ? fail(409, 'ALREADY_ENROLLED', 'Ya tienes este curso')
        : json({ kind: 'redirect', orderId: 'o1', url: `${API}/api/sim-webpay/pay`, token: 'SIM1', simulated: true })
    }
    const progress = { total: 2, completed: completed.size, ratio: completed.size / 2, completedIds: [...completed], lastLessonId: null }
    if (path === '/api/campus/dashboard') {
      return json({ courses: api.enrolled ? [{ courseId: COURSE, title: course.title, enrollment: { expiresAt: null, daysLeft: null, expiringSoon: false }, progress, continue: null, certificateId: null }] : [] })
    }
    if (!api.enrolled) return fail(403, 'NO_ACCESS', 'No tienes una matrícula vigente en este curso')
    const base = `/api/campus/courses/${COURSE}`
    if (path === base) {
      return json({ course, enrollment: { expiresAt: '2027-12-24T12:00:00Z' }, progress, resources: [], assessments: [config('m1-practica', 'practice'), config('final', 'final')] })
    }
    const lesson = /\/lessons\/([^/]+)(\/activity)?$/.exec(path)
    if (lesson?.[2]) {
      if ((body as { reachedEnd: boolean }).reachedEnd) completed.add(lesson[1])
      return json({ completed: completed.has(lesson[1]) })
    }
    if (lesson) {
      const l = lessons.find((x) => x.lessonId === lesson[1])!
      return json({ courseId: COURSE, module: { moduleId: 'm1', title: 'Módulo de ejemplo' }, lesson: { ...l, body: l.body || 'Contenido inventado de la segunda lección.' } })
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
