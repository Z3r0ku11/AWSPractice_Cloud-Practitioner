import { describe, expect, it } from 'vitest'
import { makeBank, makeQuestion } from '../../test/fixtures'
import type { QuestionStats } from '../../types/progress'
import { isAnswerCorrect } from '../scoring'
import {
  availableCount,
  checkAnswer,
  createRng,
  createSession,
  finishSession,
  goTo,
  selectQuestions,
  setAnswer,
  shuffle,
  shuffleOptions,
  toggleMarked,
} from './index'

const NOW = new Date('2026-01-15T10:00:00.000Z')
const stat = (lastCorrect: boolean, consecutiveCorrect = lastCorrect ? 1 : 0): QuestionStats => ({
  attempts: 2,
  correct: 1,
  consecutiveCorrect,
  lastCorrect,
  lastAnsweredAt: NOW.toISOString(),
})
const ids = (qs: { questionId: string }[]) => qs.map((q) => q.questionId)

describe('rng', () => {
  it('is deterministic for a seed and differs across seeds', () => {
    const a = createRng(42)
    const b = createRng(42)
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
    expect(createRng(1)()).not.toBe(createRng(2)())
  })

  it('shuffle keeps every item and does not mutate the input', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8]
    const out = shuffle(input, createRng(3))
    expect([...out].sort()).toEqual(input)
    expect(input).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })
})

describe('selectQuestions', () => {
  const bank = makeBank(20, ['D1', 'D2', 'D3', null])

  it('is deterministic per seed and caps the count at availability', () => {
    const a = selectQuestions(bank, { mode: 'all', count: 8, seed: 5 })
    const b = selectQuestions(bank, { mode: 'all', count: 8, seed: 5 })
    expect(ids(a)).toEqual(ids(b))
    expect(a).toHaveLength(8)
    expect(selectQuestions(bank, { mode: 'all', count: 500, seed: 5 })).toHaveLength(20)
    expect(selectQuestions(bank, { mode: 'all', count: 0, seed: 5 })).toHaveLength(0)
  })

  it('never repeats a question, even when the bank has duplicate ids', () => {
    const dup = [...bank, makeQuestion('q1'), makeQuestion('q2')]
    const out = ids(selectQuestions(dup, { mode: 'all', count: 100, seed: 9 }))
    expect(new Set(out).size).toBe(out.length)
    expect(out).toHaveLength(20)
  })

  it('domain mode filters by domainId', () => {
    const out = selectQuestions(bank, { mode: 'domain', domainId: 'D2', count: 100, seed: 1 })
    expect(out.length).toBe(5)
    expect(out.every((q) => q.domainId === 'D2')).toBe(true)
  })

  it('competency mode filters by taskId and ignores questions without one', () => {
    const tasks = [
      makeQuestion('t1', { taskId: '1.1' }),
      makeQuestion('t2', { taskId: '1.1' }),
      makeQuestion('t3', { taskId: '1.2' }),
      makeQuestion('t4', { taskId: null }),
    ]
    expect(ids(selectQuestions(tasks, { mode: 'competency', taskId: '1.1', count: 10, seed: 1 })).sort()).toEqual(['t1', 't2'])
    expect(selectQuestions(tasks, { mode: 'competency', count: 10, seed: 1 })).toHaveLength(0)
  })

  it('never-answered, incorrect and favorites use stats and favorites', () => {
    const stats = { q1: stat(true), q2: stat(false), q3: stat(false) }
    const never = selectQuestions(bank, { mode: 'never-answered', count: 100, seed: 1, stats })
    expect(never).toHaveLength(17)
    expect(ids(never)).not.toContain('q1')

    const wrong = selectQuestions(bank, { mode: 'incorrect', count: 100, seed: 1, stats })
    expect(ids(wrong).sort()).toEqual(['q2', 'q3'])

    const fav = selectQuestions(bank, { mode: 'favorites', count: 100, seed: 1, favorites: ['q4', 'q9', 'missing'] })
    expect(ids(fav).sort()).toEqual(['q4', 'q9'])
    expect(selectQuestions(bank, { mode: 'favorites', count: 100, seed: 1 })).toHaveLength(0)
  })

  it('smart-review orders wrong > never answered > not mastered > mastered', () => {
    const small = makeBank(4)
    const stats = { q1: stat(true, 3), q2: stat(false), q3: stat(true, 1) } // q4 never answered
    const out = ids(selectQuestions(small, { mode: 'smart-review', count: 4, seed: 11, stats }))
    expect(out).toEqual(['q2', 'q4', 'q3', 'q1'])
    expect(ids(selectQuestions(small, { mode: 'smart-review', count: 2, seed: 11, stats }))).toEqual(['q2', 'q4'])
  })

  it('availableCount reports the pool size', () => {
    expect(availableCount(bank, { mode: 'domain', domainId: 'D1' })).toBe(5)
    expect(availableCount(bank, { mode: 'all' })).toBe(20)
  })
})

describe('shuffleOptions', () => {
  it('reorders options but preserves ids, texts and the correct answers', () => {
    const q = makeQuestion('q1', { correctAnswers: ['C'], options: ['A', 'B', 'C', 'D', 'E'].map((id) => ({ id, text: `Text ${id}` })) })
    const orders = new Set<string>()
    for (let seed = 0; seed < 20; seed += 1) {
      const s = shuffleOptions(q, seed)
      expect(s.options.map((o) => o.id).sort()).toEqual(['A', 'B', 'C', 'D', 'E'])
      for (const o of s.options) expect(o.text).toBe(`Text ${o.id}`)
      expect(s.correctAnswers).toEqual(['C'])
      expect(isAnswerCorrect(s, ['C'])).toBe(true)
      orders.add(s.options.map((o) => o.id).join(''))
    }
    expect(orders.size).toBeGreaterThan(1)
    expect(q.options.map((o) => o.id)).toEqual(['A', 'B', 'C', 'D', 'E']) // input untouched
  })
})

describe('session', () => {
  const qs = makeBank(5)
  const make = () =>
    createSession({ id: 's1', certId: 'clf-c02', mode: 'practice', selection: 'all', questions: qs, seed: 4, now: NOW })

  it('creates a session with unique questions and option orders that keep ids', () => {
    const s = createSession({
      id: 's1', certId: 'clf-c02', mode: 'mock', selection: 'all', seed: 4, now: NOW,
      questions: [...qs, qs[0]], timeLimitSec: 600,
    })
    expect(s.questionIds).toEqual(['q1', 'q2', 'q3', 'q4', 'q5'])
    expect(s.timeLimitSec).toBe(600)
    for (const id of s.questionIds) expect([...s.optionOrder[id]].sort()).toEqual(['A', 'B', 'C', 'D'])
    expect(s.startedAt).toBe(NOW.toISOString())
  })

  it('sets answers (sorted, deduplicated, only known options) and locks checked answers', () => {
    let s = setAnswer(make(), 'q1', ['C', 'A', 'A', 'Z'])
    expect(s.answers.q1).toEqual(['A', 'C'])
    expect(checkAnswer(make(), 'q1').checked).toEqual([]) // nothing selected yet
    s = checkAnswer(s, 'q1')
    expect(s.checked).toEqual(['q1'])
    expect(setAnswer(s, 'q1', ['B']).answers.q1).toEqual(['A', 'C']) // locked
    expect(setAnswer(s, 'unknown', ['A']).answers.unknown).toBeUndefined()
  })

  it('toggles marks and clamps navigation', () => {
    let s = toggleMarked(make(), 'q2')
    expect(s.marked).toEqual(['q2'])
    s = toggleMarked(s, 'q2')
    expect(s.marked).toEqual([])
    expect(goTo(s, 99).currentIndex).toBe(4)
    expect(goTo(s, -3).currentIndex).toBe(0)
  })

  it('finishes with a score and summary, and rejects further answers', () => {
    let s = make()
    s = setAnswer(s, 'q1', ['B'])
    s = setAnswer(s, 'q2', ['A'])
    const done = finishSession(s, qs, NOW)
    expect(done.result).toMatchObject({ total: 5, answered: 2, correct: 1, incorrect: 1, unanswered: 3, percent: 20 })
    expect(done.summary).toMatchObject({ id: 's1', total: 5, answered: 2, correct: 1, percent: 20, finishedAt: NOW.toISOString() })
    expect(setAnswer(done.session, 'q3', ['B']).answers.q3).toBeUndefined()
  })
})
