import { describe, expect, it } from 'vitest'
import { getCertification } from '../../certifications'
import { makeBank, makeMulti, makeQuestion } from '../../test/fixtures'
import type { QuestionStats } from '../../types/progress'
import {
  NO_DOMAIN,
  applyAnswersToStats,
  computeDomainMetrics,
  computeMetrics,
  weakestDomains,
} from './index'

const T1 = new Date('2026-01-15T10:00:00.000Z')
const T2 = new Date('2026-01-16T10:00:00.000Z')
const stat = (attempts: number, correct: number, consecutiveCorrect: number, lastCorrect: boolean): QuestionStats => ({
  attempts, correct, consecutiveCorrect, lastCorrect, lastAnsweredAt: T1.toISOString(),
})

describe('applyAnswersToStats', () => {
  const qs = [makeQuestion('q1'), makeMulti('m1'), makeQuestion('q2')]

  it('records only answered questions and does not mutate the input', () => {
    const before = {}
    const next = applyAnswersToStats(before, qs, { q1: ['B'], m1: ['A'] }, T1)
    expect(before).toEqual({})
    expect(Object.keys(next).sort()).toEqual(['m1', 'q1'])
    expect(next.q1).toEqual(stat(1, 1, 1, true))
    expect(next.m1).toEqual(stat(1, 0, 0, false)) // partial multi-answer is wrong
  })

  it('accumulates streaks and resets them on a wrong answer', () => {
    let s = applyAnswersToStats({}, qs, { q1: ['B'] }, T1)
    s = applyAnswersToStats(s, qs, { q1: ['B'] }, T2)
    expect(s.q1).toMatchObject({ attempts: 2, correct: 2, consecutiveCorrect: 2, lastCorrect: true })
    expect(s.q1.lastAnsweredAt).toBe(T2.toISOString())
    s = applyAnswersToStats(s, qs, { q1: ['A'] }, T2)
    expect(s.q1).toMatchObject({ attempts: 3, correct: 2, consecutiveCorrect: 0, lastCorrect: false })
  })
})

describe('computeMetrics', () => {
  const bank = makeBank(10)

  it('returns null (not 0) for every ratio when there is no data', () => {
    const m = computeMetrics(bank, {})
    expect(m).toMatchObject({
      total: 10, answered: 0, attempts: 0,
      coverage: null, performance: null, mastery: null, correct: null, incorrect: null, toReview: null,
    })
  })

  it('returns null for an empty question set', () => {
    expect(computeMetrics([], {}).coverage).toBeNull()
  })

  it('computes coverage, performance, mastery, correct, incorrect and to-review', () => {
    const stats = {
      q1: stat(2, 2, 2, true), // mastered
      q2: stat(3, 1, 1, true),
      q3: stat(2, 0, 0, false),
      q4: stat(1, 0, 0, false),
    }
    const m = computeMetrics(bank, stats)
    expect(m.answered).toBe(4)
    expect(m.attempts).toBe(8)
    expect(m.coverage).toBe(40) // 4 / 10
    expect(m.performance).toBe(37.5) // 3 correct / 8 attempts
    expect(m.mastery).toBe(10) // 1 / 10
    expect(m.correct).toBe(2)
    expect(m.incorrect).toBe(2)
    expect(m.toReview).toBe(2)
  })

  it('needs 2 consecutive correct answers for mastery', () => {
    expect(computeMetrics(bank, { q1: stat(1, 1, 1, true) }).mastery).toBe(0)
    expect(computeMetrics(bank, { q1: stat(2, 2, 2, true) }).mastery).toBe(10)
    expect(computeMetrics(bank, { q1: stat(3, 2, 0, false) }).mastery).toBe(0)
  })

  it('gives a real 0 (not null) once there is data and all answers are wrong', () => {
    const m = computeMetrics(bank, { q1: stat(1, 0, 0, false) })
    expect(m.performance).toBe(0)
    expect(m.correct).toBe(0)
    expect(m.incorrect).toBe(1)
    expect(m.mastery).toBe(0)
  })

  it('ignores stats of questions outside the set', () => {
    const m = computeMetrics(bank.slice(0, 2), { q9: stat(5, 5, 5, true) })
    expect(m.performance).toBeNull()
    expect(m.answered).toBe(0)
  })
})

describe('computeDomainMetrics / weakestDomains', () => {
  const clf = getCertification('clf-c02')!
  const bank = [
    makeQuestion('a1', { domainId: 'D1' }),
    makeQuestion('a2', { domainId: 'D1' }),
    makeQuestion('b1', { domainId: 'D2' }),
    makeQuestion('c1', { domainId: 'D3' }),
    makeQuestion('n1', { domainId: null }),
  ]

  it('lists configured domains in order, with null metrics where there is no data', () => {
    const r = computeDomainMetrics(bank, { a1: stat(1, 1, 1, true), b1: stat(1, 0, 0, false) }, clf.domains)
    expect(r.map((d) => d.domainId)).toEqual(['D1', 'D2', 'D3', 'D4', NO_DOMAIN])
    expect(r[0].metrics).toMatchObject({ total: 2, answered: 1, coverage: 50, performance: 100 })
    expect(r[1].metrics.performance).toBe(0)
    expect(r[2].metrics.performance).toBeNull() // D3 has questions, no answers
    expect(r[3].metrics).toMatchObject({ total: 0, performance: null, coverage: null }) // D4 has no questions
    expect(r[4]).toMatchObject({ name: 'Sin dominio', weightPercent: null })
  })

  it('omits the no-domain group when every question has a domain', () => {
    const r = computeDomainMetrics(bank.slice(0, 4), {}, clf.domains)
    expect(r.map((d) => d.domainId)).toEqual(['D1', 'D2', 'D3', 'D4'])
  })

  it('weakestDomains sorts by lowest performance and skips domains without data', () => {
    const stats = { a1: stat(1, 1, 1, true), b1: stat(1, 0, 0, false), n1: stat(1, 0, 0, false) }
    const weak = weakestDomains(computeDomainMetrics(bank, stats, clf.domains))
    expect(weak.map((d) => d.domainId)).toEqual(['D2', 'D1'])
    expect(weakestDomains(computeDomainMetrics(bank, stats, clf.domains), 1)).toHaveLength(1)
  })
})
