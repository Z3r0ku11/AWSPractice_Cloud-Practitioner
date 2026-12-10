import { describe, expect, it } from 'vitest'
import { getCertification } from '../../certifications'
import { parseBank } from '../../services/bankService'
import { makeQuestion } from '../../test/fixtures'
import { selectQuestions } from '../quiz'
import { buildExam } from './index'

// A new ACTIVE bank next to a legacy fixture (ids of the deactivated banks). The bank boundary must drop the legacy
// bank, so no exam, quiz or flashcard selection can ever contain a legacy id.
const clf = getCertification('clf-c02')!
const legacyIds = new Set(Array.from({ length: 60 }, (_, i) => `clf-c02-legacy-${i}`))
const legacyEnvelope = {
  certificationId: 'clf-c02',
  bankId: 'clf-c02',
  lifecycle: 'INACTIVE',
  questions: [...legacyIds].map((id) => makeQuestion(id)),
}
const newQuestions = clf.domains.flatMap((d) =>
  Array.from({ length: 20 }, (_, i) => makeQuestion(`clf-es-${d.id}-${i}`, { domainId: d.id })),
)
const newEnvelope = {
  certificationId: 'clf-c02',
  bankId: 'clf-es',
  bankVersion: '1',
  lifecycle: 'ACTIVE',
  questions: newQuestions,
}
const loadable = [legacyEnvelope, newEnvelope].flatMap((env) => {
  try {
    return parseBank(env, 'clf-c02').questions
  } catch {
    return []
  }
})
const hasLegacy = (qs: readonly { questionId: string }[]) => qs.some((q) => legacyIds.has(q.questionId))

describe('historical questions never reach new content', () => {
  it('the boundary rejects the INACTIVE legacy bank and keeps the new one', () => {
    expect(() => parseBank(legacyEnvelope, 'clf-c02')).toThrow()
    expect(loadable).toHaveLength(newQuestions.length)
    expect(hasLegacy(loadable)).toBe(false)
  })

  it('exams contain zero legacy ids', () => {
    const built = buildExam(loadable, clf.domains, { count: 20, seed: 11 })
    expect(built.questions.length).toBeGreaterThan(0)
    expect(hasLegacy(built.questions)).toBe(false)
  })

  it.each(['all', 'smart-review', 'never-answered', 'incorrect', 'favorites', 'domain'] as const)(
    'quiz and flashcard selection %s contains zero legacy ids even with legacy ids in stats and favorites',
    (mode) => {
      const stats = Object.fromEntries(
        [...legacyIds].map((id) => [
          id,
          { attempts: 2, correct: 0, consecutiveCorrect: 0, lastCorrect: false, lastAnsweredAt: '2026-01-01T10:00:00.000Z' },
        ]),
      )
      const picked = selectQuestions(loadable, {
        mode,
        domainId: 'D1',
        count: 1000,
        seed: 5,
        stats,
        favorites: [...legacyIds],
      })
      expect(hasLegacy(picked)).toBe(false)
    },
  )
})
