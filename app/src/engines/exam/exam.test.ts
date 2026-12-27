import { beforeEach, describe, expect, it } from 'vitest'
import { getCertification } from '../../certifications'
import { loadExams, parseExams, saveExams, emptyExams } from '../../services/storage'
import { makeMulti, makeQuestion } from '../../test/fixtures'
import type { Question } from '../../types/question'
import { setAnswer, toggleMarked } from '../quiz'
import {
  allocateByWeight,
  autoFinishIfExpired,
  buildExam,
  elapsedSec,
  finishExam,
  isExpired,
  planExam,
  recordFinishedExam,
  remainingSec,
  reviewExam,
  startExam,
} from './index'

const domains = getCertification('pmp-2026')!.domains // 33 / 41 / 26

function bank(perDomain: number): Question[] {
  return domains.flatMap((d) =>
    Array.from({ length: perDomain }, (_, i) => makeQuestion(`${d.id}-${i}`, { domainId: d.id })),
  )
}

describe('allocateByWeight', () => {
  it('sums to the requested total and follows the weights', () => {
    expect(allocateByWeight(180, [33, 41, 26])).toEqual([59, 74, 47]) // 59.4, 73.8, 46.8
    expect(allocateByWeight(100, [33, 41, 26])).toEqual([33, 41, 26])
    for (const n of [1, 7, 65, 99, 180]) {
      expect(allocateByWeight(n, [33, 41, 26]).reduce((s, x) => s + x, 0)).toBe(n)
    }
  })
  it('returns zeros for an empty or invalid request', () => {
    expect(allocateByWeight(0, [30, 70])).toEqual([0, 0])
    expect(allocateByWeight(10, [0, 0])).toEqual([0, 0])
  })
})

describe('buildExam', () => {
  it('draws each domain according to its weight without repeating a question', () => {
    const { plan, questions } = buildExam(bank(100), domains, { count: 100, seed: 7 })
    expect(plan.sufficient).toBe(true)
    expect(questions).toHaveLength(100)
    expect(new Set(questions.map((q) => q.questionId)).size).toBe(100)
    const count = (id: string) => questions.filter((q) => q.domainId === id).length
    expect([count('people'), count('process'), count('business-environment')]).toEqual([33, 41, 26])
  })
  it('is deterministic for a seed and differs for another seed', () => {
    const b = bank(60)
    const ids = (seed: number) => buildExam(b, domains, { count: 50, seed }).questions.map((q) => q.questionId)
    expect(ids(1)).toEqual(ids(1))
    expect(ids(1)).not.toEqual(ids(2))
  })
  it('ignores duplicated ids and questions without a configured domain', () => {
    const b = [...bank(15), ...bank(15), makeQuestion('no-domain', { domainId: null }), makeQuestion('x', { domainId: 'zz' })]
    const { questions } = buildExam(b, domains, { count: 30, seed: 3 })
    expect(new Set(questions.map((q) => q.questionId)).size).toBe(30)
    expect(questions.every((q) => domains.some((d) => d.id === q.domainId))).toBe(true)
  })
  it('reports an insufficient bank and returns no questions', () => {
    const { plan, questions } = buildExam(bank(5), domains, { count: 100, seed: 1 })
    expect(plan.sufficient).toBe(false)
    expect(plan.shortfall.map((s) => s.domainId)).toEqual(['people', 'process', 'business-environment'])
    expect(questions).toEqual([])
  })
  it('is insufficient for a size of zero or an invalid size', () => {
    expect(planExam(bank(5), domains, 0).sufficient).toBe(false)
    expect(planExam(bank(5), domains, Number.NaN).sufficient).toBe(false)
  })
})

describe('timer', () => {
  const start = new Date('2026-03-01T10:00:00.000Z')
  const session = (limit: number | null) =>
    startExam({ id: 'e1', certId: 'pmp-2026', questions: [makeQuestion('a')], seed: 1, now: start, durationSec: limit })
  it('derives the remaining time from the stored start so it survives a reload', () => {
    const s = session(600)
    const at = (sec: number) => start.getTime() + sec * 1000
    expect(remainingSec(s, at(0))).toBe(600)
    expect(remainingSec(s, at(125))).toBe(475)
    expect(remainingSec(JSON.parse(JSON.stringify(s)), at(125))).toBe(475)
    expect(remainingSec(s, at(9999))).toBe(0)
  })
  it('has no remaining time without a limit (null, not 0) and still counts elapsed time', () => {
    const s = session(null)
    expect(remainingSec(s, start.getTime() + 5000)).toBeNull()
    expect(isExpired(s, start.getTime() + 10 ** 9)).toBe(false)
    expect(elapsedSec(s, start.getTime() + 61_000)).toBe(61)
  })
  it('expires exactly at the deadline', () => {
    const s = session(60)
    expect(isExpired(s, start.getTime() + 59_999)).toBe(false)
    expect(isExpired(s, start.getTime() + 60_000)).toBe(true)
  })
})

describe('finishing an exam', () => {
  const start = new Date('2026-03-01T10:00:00.000Z')
  const qs = [
    makeQuestion('s1', { domainId: 'people' }),
    makeMulti('m1', { domainId: 'process' }),
    makeQuestion('s2', { domainId: 'process' }),
  ]
  const base = () => {
    let s = startExam({ id: 'e1', certId: 'pmp-2026', questions: qs, seed: 5, now: start, durationSec: 600 })
    s = setAnswer(s, 's1', ['B']) // correct
    s = setAnswer(s, 'm1', ['A']) // multiple: partial is wrong
    return s
  }
  it('scores single and multiple answers and breaks results down by domain', () => {
    const f = finishExam(base(), qs, new Date(start.getTime() + 100_000), 'official')
    expect(f.result).toMatchObject({ total: 3, answered: 2, correct: 1, unanswered: 1 })
    expect(f.record.percent).toBeCloseTo(33.333, 2)
    expect(f.record.autoFinished).toBe(false)
    expect(f.record.durationSource).toBe('official')
    expect(f.record.byDomain).toContainEqual({ domainId: 'people', total: 1, correct: 1, percent: 100 })
    expect(f.record.byDomain).toContainEqual({ domainId: 'process', total: 2, correct: 0, percent: 0 })
    expect(f.summary.mode).toBe('mock')
  })
  it('auto-finishes at the deadline, not at the late time the page was reopened', () => {
    const late = new Date(start.getTime() + 3_600_000)
    expect(autoFinishIfExpired(base(), qs, new Date(start.getTime() + 599_000), 'user')).toBeNull()
    const f = autoFinishIfExpired(base(), qs, late, 'user')!
    expect(f.record.autoFinished).toBe(true)
    expect(f.record.finishedAt).toBe(new Date(start.getTime() + 600_000).toISOString())
    expect(f.session.finishedAt).toBe(f.record.finishedAt)
  })
  it('records no duration source when there was no time limit', () => {
    const s = startExam({ id: 'e2', certId: 'pmp-2026', questions: qs, seed: 5, now: start, durationSec: null })
    const f = finishExam(s, qs, new Date(start.getTime() + 5000), 'user')
    expect(f.record.durationSec).toBeNull()
    expect(f.record.durationSource).toBeNull()
  })
  it('returns percent null (not 0) for an exam with no questions', () => {
    const s = startExam({ id: 'e3', certId: 'pmp-2026', questions: [], seed: 5, now: start, durationSec: null })
    expect(finishExam(s, [], start, null).record.percent).toBeNull()
  })
  it('marks questions for review and lists them in the review', () => {
    const s = toggleMarked(base(), 'm1')
    const review = reviewExam(finishExam(s, qs, start, null).session, qs)
    expect(review).toHaveLength(3)
    const byId = Object.fromEntries(review.map((r) => [r.question.questionId, r]))
    expect(byId.s1).toMatchObject({ answered: true, correct: true, marked: false })
    expect(byId.m1).toMatchObject({ answered: true, correct: false, marked: true })
    expect(byId.s2).toMatchObject({ answered: false, correct: false })
  })
})

describe('exam persistence (cph:v1:<certId>:exams)', () => {
  beforeEach(() => localStorage.clear())
  const start = new Date('2026-03-01T10:00:00.000Z')
  const qs = [makeQuestion('s1', { domainId: 'people' })]
  it('stores the active exam and the history, and reloads them', () => {
    const active = startExam({ id: 'e1', certId: 'pmp-2026', questions: qs, seed: 1, now: start, durationSec: 60 })
    const state = { ...emptyExams('pmp-2026'), active, durationSource: 'user' as const }
    expect(saveExams(state)).toBe(true)
    expect(localStorage.getItem('cph:v1:pmp-2026:exams')).not.toBeNull()
    expect(loadExams('pmp-2026')).toEqual(state)
    const finished = finishExam(active, qs, new Date(start.getTime() + 1000), 'user')
    saveExams(recordFinishedExam(state, finished))
    const reloaded = loadExams('pmp-2026')
    expect(reloaded.history).toHaveLength(1)
    expect(reloaded.active?.finishedAt).not.toBeNull()
  })
  it('does not duplicate a record when the same exam is finished twice', () => {
    const active = startExam({ id: 'e1', certId: 'pmp-2026', questions: qs, seed: 1, now: start, durationSec: null })
    const f = finishExam(active, qs, start, null)
    const once = recordFinishedExam(emptyExams('pmp-2026'), f)
    expect(recordFinishedExam(once, f).history).toHaveLength(1)
  })
  it('falls back to an empty state for corrupt or foreign data', () => {
    localStorage.setItem('cph:v1:pmp-2026:exams', '{not json')
    expect(loadExams('pmp-2026')).toEqual(emptyExams('pmp-2026'))
    expect(parseExams({ version: 1, certId: 'other', history: [], active: null }, 'pmp-2026')).toBeNull()
    expect(parseExams({ version: 1, certId: 'pmp-2026', history: [{ id: 1 }], active: null }, 'pmp-2026')).toBeNull()
    expect(parseExams({ version: 1, certId: 'pmp-2026', history: [], active: { version: 1 } }, 'pmp-2026')).toBeNull()
    expect(parseExams({ version: 2, certId: 'pmp-2026', history: [], active: null }, 'pmp-2026')).toBeNull()
  })
})
