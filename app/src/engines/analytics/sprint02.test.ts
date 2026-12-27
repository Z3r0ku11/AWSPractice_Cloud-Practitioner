import { describe, expect, it } from 'vitest'
import { getCertification } from '../../certifications'
import { makeBank, makeQuestion } from '../../test/fixtures'
import type { QuestionStats } from '../../types/progress'
import {
  MASTERY_STREAK,
  computeApproachMetrics,
  computeDomainMetrics,
  computeEcoCoverage,
  computeMetrics,
  computeTaskMetrics,
  knowledgeGaps,
} from './index'

const AT = '2026-01-15T10:00:00.000Z'
const stat = (attempts: number, correct: number, consecutiveCorrect: number, lastCorrect: boolean): QuestionStats => ({
  attempts, correct, consecutiveCorrect, lastCorrect, lastAnsweredAt: AT,
})

describe('regression: approved dashboard formulas stay exactly as defined in Sprint 01', () => {
  // 10 questions; 5 answered with 12 attempts of which 6 were correct.
  const bank = makeBank(10)
  const stats = {
    q1: stat(2, 2, 2, true),
    q2: stat(3, 1, 1, true),
    q3: stat(2, 0, 0, false),
    q4: stat(1, 0, 0, false),
    q5: stat(4, 3, 3, true),
  }
  const m = computeMetrics(bank, stats)
  it('coverage = answered questions / total questions', () => expect(m.coverage).toBe(50))
  it('performance = correct attempts / attempts', () => {
    expect(m.attempts).toBe(12)
    expect(m.performance).toBe(50)
  })
  it('mastery = questions with the mastery streak / total questions', () => {
    expect(MASTERY_STREAK).toBe(2)
    expect(m.mastery).toBe(20)
  })
  it('correct / incorrect / to-review use the last attempt of each answered question', () => {
    expect([m.correct, m.incorrect, m.toReview]).toEqual([3, 2, 2])
  })
  it('keeps null (never 0) when nothing was answered', () => {
    expect(computeMetrics(bank, {})).toMatchObject({
      coverage: null, performance: null, mastery: null, correct: null, incorrect: null, toReview: null,
    })
  })
  it('computes the same values per domain from the same data', () => {
    const d = computeDomainMetrics(bank, stats, getCertification('clf-c02')!.domains)
    expect(d.find((x) => x.domainId === 'D1')!.metrics.total).toBe(5)
  })
})

describe('ECO task and enabler coverage', () => {
  const tasks = getCertification('pmp-2026')!.ecoTasks!
  const q = (id: string, taskId: string | null, enablerIds: string[], over = {}) =>
    makeQuestion(id, { certificationId: 'pmp-2026', domainId: 'people', taskId, enablerIds, ...over })
  it('defines the verified ECO outline: 26 tasks (8/10/8) and 138 enablers', () => {
    expect(tasks).toHaveLength(26)
    const byDomain = (d: string) => tasks.filter((t) => t.domainId === d).length
    expect([byDomain('people'), byDomain('process'), byDomain('business-environment')]).toEqual([8, 10, 8])
    expect(tasks.reduce((s, t) => s + t.enablerCount, 0)).toBe(138)
  })
  it('measures bank coverage and learner coverage separately', () => {
    const bank = [
      q('a', 'people-t01', ['people-t01-e01', 'people-t01-e02']),
      q('b', 'people-t02', ['people-t02-e01']),
      q('c', 'unknown-task', ['unknown-e01']), // outside the ECO: ignored
      q('d', null, []),
    ]
    const none = computeEcoCoverage(bank, {}, tasks)
    expect(none.tasks).toEqual({ total: 26, withQuestions: 2, answered: 0 })
    expect(none.enablers).toEqual({ total: 138, withQuestions: 3, answered: 0 })
    expect(none.taskBankCoverage).toBeCloseTo((2 / 26) * 100, 8)
    expect(none.taskAnsweredCoverage).toBeNull() // no data yet, not 0
    expect(none.enablerAnsweredCoverage).toBeNull()
    expect(none.tasksWithoutQuestions).toHaveLength(24)
    const some = computeEcoCoverage(bank, { a: stat(1, 1, 1, true) }, tasks)
    expect(some.tasks.answered).toBe(1)
    expect(some.enablers.answered).toBe(2)
    expect(some.taskAnsweredCoverage).toBeCloseTo((1 / 26) * 100, 8)
  })
  it('has no percentages without ECO tasks', () => {
    const c = computeEcoCoverage([], {}, [])
    expect(c.taskBankCoverage).toBeNull()
    expect(c.enablerBankCoverage).toBeNull()
  })
  it('reports a real 0 % bank coverage for an empty bank when ECO tasks exist', () => {
    expect(computeEcoCoverage([], {}, tasks).taskBankCoverage).toBe(0)
  })
  it('computes metrics per task in ECO order', () => {
    const bank = [q('a', 'people-t01', []), q('b', 'people-t01', []), q('c', 'people-t02', [])]
    const tm = computeTaskMetrics(bank, { a: stat(1, 1, 1, true) }, tasks)
    expect(tm).toHaveLength(26)
    expect(tm[0]).toMatchObject({ taskId: 'people-t01', metrics: { total: 2, answered: 1, coverage: 50, performance: 100 } })
    expect(tm[1].metrics.performance).toBeNull()
    expect(tm[2].metrics.total).toBe(0)
  })
})

describe('approach performance and knowledge gaps', () => {
  const tasks = getCertification('pmp-2026')!.ecoTasks!
  it('groups by approach, keeps order and omits the empty "none" group', () => {
    const bank = [
      makeQuestion('a', { developmentApproach: 'predictive' }),
      makeQuestion('b', { developmentApproach: 'adaptive' }),
      makeQuestion('c', { developmentApproach: 'adaptive' }),
    ]
    const r = computeApproachMetrics(bank, { b: stat(2, 1, 0, false), c: stat(1, 1, 1, true) })
    expect(r.map((x) => x.approach)).toEqual(['predictive', 'adaptive', 'hybrid'])
    expect(r[0].metrics.performance).toBeNull()
    expect(r[1].metrics.performance).toBeCloseTo(66.666, 2)
    expect(r[2].metrics.total).toBe(0)
    expect(computeApproachMetrics([makeQuestion('z', { developmentApproach: null })], {}).map((x) => x.approach)).toContain('none')
  })
  it('lists weak, unexplored and uncovered tasks', () => {
    const q = (id: string, taskId: string) => makeQuestion(id, { certificationId: 'pmp-2026', taskId })
    const bank = [q('a', 'people-t01'), q('b', 'people-t02'), q('c', 'people-t03')]
    const stats = { a: stat(4, 1, 0, false), b: stat(2, 2, 2, true) }
    const g = knowledgeGaps(computeTaskMetrics(bank, stats, tasks), 70, 5)
    expect(g.weak.map((t) => t.taskId)).toEqual(['people-t01'])
    expect(g.unexplored.map((t) => t.taskId)).toEqual(['people-t03'])
    expect(g.withoutQuestions).toHaveLength(23)
  })
  it('limits and orders weak tasks by lowest performance', () => {
    const q = (id: string, taskId: string) => makeQuestion(id, { certificationId: 'pmp-2026', taskId })
    const bank = [q('a', 'people-t01'), q('b', 'people-t02'), q('c', 'people-t03')]
    const stats = { a: stat(4, 2, 0, false), b: stat(4, 1, 0, false), c: stat(4, 3, 0, false) }
    const g = knowledgeGaps(computeTaskMetrics(bank, stats, tasks), 90, 2)
    expect(g.weak.map((t) => t.taskId)).toEqual(['people-t02', 'people-t01'])
  })
})
