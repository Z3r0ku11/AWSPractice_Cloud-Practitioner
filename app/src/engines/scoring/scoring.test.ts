import { describe, expect, it } from 'vitest'
import { makeMulti, makeQuestion } from '../../test/fixtures'
import { isAnswerCorrect, scoreAnswers, scoreByDomain } from './index'

describe('isAnswerCorrect', () => {
  it('single answer needs the exact option', () => {
    const q = makeQuestion('q1')
    expect(isAnswerCorrect(q, ['B'])).toBe(true)
    expect(isAnswerCorrect(q, ['A'])).toBe(false)
    expect(isAnswerCorrect(q, [])).toBe(false)
    expect(isAnswerCorrect(q, ['A', 'B'])).toBe(false)
  })

  it('multiple answer requires the exact set, in any order', () => {
    const q = makeMulti('m1') // A, C
    expect(isAnswerCorrect(q, ['A', 'C'])).toBe(true)
    expect(isAnswerCorrect(q, ['C', 'A'])).toBe(true)
    expect(isAnswerCorrect(q, ['A'])).toBe(false) // partial
    expect(isAnswerCorrect(q, ['A', 'B', 'C'])).toBe(false) // superset
    expect(isAnswerCorrect(q, ['A', 'B'])).toBe(false)
    expect(isAnswerCorrect(q, ['A', 'A'])).toBe(false) // duplicates do not complete the set
  })
})

describe('scoreAnswers', () => {
  const qs = [makeQuestion('q1'), makeQuestion('q2'), makeMulti('m1'), makeQuestion('q3')]

  it('counts correct, incorrect and unanswered; percent is over all questions', () => {
    const r = scoreAnswers(qs, { q1: ['B'], q2: ['A'], m1: ['A', 'C'] })
    expect(r).toEqual({ total: 4, answered: 3, correct: 2, incorrect: 1, unanswered: 1, percent: 50 })
  })

  it('treats an empty selection as unanswered', () => {
    expect(scoreAnswers(qs, { q1: [] }).answered).toBe(0)
  })

  it('returns percent 0 (not null) when questions exist and none is correct', () => {
    expect(scoreAnswers(qs, {}).percent).toBe(0)
  })

  it('returns percent null when there are no questions', () => {
    expect(scoreAnswers([], {}).percent).toBeNull()
  })
})

describe('scoreByDomain', () => {
  it('groups by domain, keeping null for questions without a domain', () => {
    const qs = [
      makeQuestion('a', { domainId: 'D1' }),
      makeQuestion('b', { domainId: 'D1' }),
      makeQuestion('c', { domainId: null }),
    ]
    const r = scoreByDomain(qs, { a: ['B'], b: ['A'], c: ['B'] })
    expect(r.find((d) => d.domainId === 'D1')).toMatchObject({ total: 2, correct: 1, percent: 50 })
    expect(r.find((d) => d.domainId === null)).toMatchObject({ total: 1, correct: 1, percent: 100 })
  })
})
