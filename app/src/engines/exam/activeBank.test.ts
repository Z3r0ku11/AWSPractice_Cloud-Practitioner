import { describe, expect, it } from 'vitest'
import { getCertification } from '../../certifications'
import { computeMetrics } from '../analytics'
import { buildExam } from './index'
import { selectQuestions } from '../quiz'
import { makeQuestion } from '../../test/fixtures'

// Selection engines only see the questions of the bank they are given (the active bank). Ids that exist only in
// stats, favorites or old sessions of a previous bank can never be selected or counted.
const clf = getCertification('clf-c02')!
const active = clf.domains.flatMap((d) =>
  Array.from({ length: 20 }, (_, i) => makeQuestion(`new-${d.id}-${i}`, { domainId: d.id })),
)
const activeIds = new Set(active.map((q) => q.questionId))
const oldStats = {
  'old-1': { attempts: 3, correct: 1, consecutiveCorrect: 0, lastCorrect: false, lastAnsweredAt: '2026-01-01T10:00:00.000Z' },
}

describe('no question outside the active bank is selectable', () => {
  it.each(['all', 'smart-review', 'never-answered', 'incorrect', 'favorites', 'domain'] as const)(
    'quiz selection %s only returns active-bank questions',
    (mode) => {
      const picked = selectQuestions(active, {
        mode,
        domainId: 'D1',
        count: 1000,
        seed: 7,
        stats: oldStats,
        favorites: ['old-1', 'new-D1-0'],
      })
      for (const q of picked) expect(activeIds.has(q.questionId)).toBe(true)
    },
  )

  it('an exam is built from the active bank only', () => {
    const built = buildExam(active, clf.domains, { count: 20, seed: 3 })
    expect(built.plan.sufficient).toBe(true)
    for (const q of built.questions) expect(activeIds.has(q.questionId)).toBe(true)
  })

  it('an empty active bank yields no questions and an insufficient exam plan', () => {
    expect(selectQuestions([], { mode: 'all', count: 10, seed: 1 })).toEqual([])
    const built = buildExam([], clf.domains, { count: 10, seed: 1 })
    expect(built.questions).toEqual([])
    expect(built.plan.sufficient).toBe(false)
  })

  it('statistics ignore results of questions that are not in the active bank', () => {
    const m = computeMetrics(active, oldStats)
    expect(m.answered).toBe(0)
    expect(m.coverage).toBeNull()
  })
})
