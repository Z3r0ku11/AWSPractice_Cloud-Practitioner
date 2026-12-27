import { describe, expect, it } from 'vitest'
import { daysLeft, nextStep, orderName, recentPending, toReview, weakTopics } from './spaceData'
import type { CampusCourseResponse, Grade, Order, PlanBlock } from './types'

const grade = (assessmentId: string, score: number, day: number, extra: Partial<Grade> = {}): Grade => ({
  attemptId: `${assessmentId}-${day}`, courseId: 'c', courseTitle: 'Curso', assessmentId, title: assessmentId, kind: 'practice',
  score, passingScore: 0.7, passed: score >= 0.7, submittedAt: `2026-12-${day}T12:00:00Z`, ...extra,
})
const order = (extra: Partial<Order>): Order => ({
  orderId: 'o', buyOrder: 'B', productId: 'prod-x', courseId: '', totalClp: 1, status: 'PENDING', createdAt: '2026-12-26T10:00:00Z', ...extra,
})

describe('results to go over', () => {
  it('lists quizzes never passed, with the latest result', () => {
    const grades = [grade('a', 0.4, 12), grade('a', 0.6, 14), grade('b', 0.2, 12), grade('b', 0.9, 13), grade('c', 0.5, 10)]
    expect(toReview(grades).map((g) => [g.assessmentId, g.score])).toEqual([['c', 0.5], ['a', 0.6]])
  })

  it('adds up topics from the latest attempts, below the pass mark', () => {
    const grades = [
      grade('a', 0.1, 10, { byDomain: { Costos: { correct: 0, total: 10 } } }),
      grade('a', 0.5, 12, { byDomain: { Costos: { correct: 5, total: 10 }, Riesgos: { correct: 9, total: 10 } } }),
      grade('b', 0.3, 11, { byDomain: { Costos: { correct: 1, total: 10 }, Equipo: { correct: 1, total: 2 } } }),
      grade('c', 0.3, 11, { byDomain: { General: { correct: 3, total: 10 } } }),
      grade('d', 0.3, 11),
    ]
    expect(weakTopics(grades).map((t) => [t.topic, t.correct, t.total])).toEqual([['Costos', 6, 20], ['Equipo', 1, 2]])
  })
})

describe('next step', () => {
  const block = (blockId: string, kind: PlanBlock['kind'], extra: Partial<PlanBlock> = {}): PlanBlock => ({ blockId, kind, title: blockId, minutes: 5, ...extra })
  const data = (completedIds: string[], extra: Partial<CampusCourseResponse> = {}) =>
    ({
      course: {
        courseId: 'c', modules: [],
        studyPlan: { weeks: 1, sessionsPerWeek: 1, calendar: [{ week: 1, sessions: [{ kind: 'lesson', title: 's', minutes: 5, blocks: [block('l1', 'lesson', { lessonId: 'l1' }), block('r', 'review'), block('final', 'exam', { assessmentId: 'final' })] }] }] },
      },
      assessments: [{ assessmentId: 'q', kind: 'practice', title: 'Cuestionario' }, { assessmentId: 'final', kind: 'final', title: 'Simulador' }],
      progress: { completedIds },
      ...extra,
    }) as unknown as CampusCourseResponse
  const personalPlan = { startDate: '2026-12-01', limitDate: '2027-03-01', weekdays: [1], minutesPerDay: 60, days: [{ date: '2026-12-07', blockIds: ['l1', 'r'] }, { date: '2026-12-14', blockIds: ['final'] }] }
  const context = (d: CampusCourseResponse, ticks: string[] | null, grades: Grade[] = []) => ({ courseId: 'c', data: d, grades: { grades }, ticks: ticks && new Set(ticks), onTick: () => undefined })

  it('gives the day of the personal plan and counts what is late', () => {
    expect(nextStep(context(data([], { personalPlan }), []), '2026-12-10')).toEqual({ next: { title: 'l1', to: '/campus/c/leccion/l1', date: '2026-12-07' }, late: 2 })
    // A plan that is over is only a reference.
    expect(nextStep(context(data([], { personalPlan }), []), '2027-03-02')).toMatchObject({ next: { date: undefined }, late: 0 })
  })

  it('skips what nobody records, and puts the quizzes before the mock exam', () => {
    expect(nextStep(context(data(['l1']), null), '2026-12-10').next?.to).toBe('/campus/c/evaluacion/q')
    expect(nextStep(context(data(['l1']), null, [grade('q', 1, 10)]), '2026-12-10').next?.to).toBe('/campus/c/evaluacion/final')
    expect(nextStep(context(data(['l1']), null, [grade('q', 1, 10), grade('final', 1, 10)]), '2026-12-10').next).toBeNull()
  })
})

describe('purchases', () => {
  it('names what was bought', () => {
    expect(orderName(order({ courseId: 'pmp-201' }))).toMatch(/PMP/)
    expect(orderName(order({ certificationId: 'clf-c02' }))).toBe('Pruebas de práctica CLF-C02')
    expect(orderName(order({ courseId: 'antiguo', productName: 'Curso antiguo' }))).toBe('Curso antiguo')
    expect(orderName(order({}))).toBe('prod-x')
  })

  it('only warns about an unconfirmed payment of the last day', () => {
    const now = Date.parse('2026-12-26T20:00:00Z')
    expect(recentPending([order({}), order({ createdAt: '2026-12-20T10:00:00Z' }), order({ status: 'PAID' })], now)).toHaveLength(1)
    expect(daysLeft('2026-12-27T10:00:00Z', now)).toBe(1)
  })
})
