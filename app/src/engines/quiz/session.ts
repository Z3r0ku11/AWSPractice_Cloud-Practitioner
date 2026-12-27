import { STORAGE_VERSION, type QuizMode, type QuizSession, type SelectionMode, type SessionSummary } from '../../types/progress'
import type { Question } from '../../types/question'
import { scoreAnswers, type ScoreResult } from '../scoring'
import { createRng, shuffle } from './rng'

export interface CreateSessionInput {
  id: string
  certId: string
  mode: QuizMode
  selection: SelectionMode
  /** Questions already chosen by selectQuestions. */
  questions: readonly Question[]
  seed: number
  now: Date
  timeLimitSec?: number | null
  returnTo?: string
}

/** Builds a session with a per-question shuffled option order (ids untouched, no repeated question). */
export function createSession(input: CreateSessionInput): QuizSession {
  const rng = createRng(input.seed ^ 0x9e3779b9)
  const questionIds: string[] = []
  const optionOrder: Record<string, string[]> = {}
  for (const q of input.questions) {
    if (optionOrder[q.questionId]) continue
    questionIds.push(q.questionId)
    optionOrder[q.questionId] = shuffle(q.options.map((o) => o.id), rng)
  }
  return {
    version: STORAGE_VERSION,
    id: input.id,
    certId: input.certId,
    mode: input.mode,
    selection: input.selection,
    seed: input.seed,
    startedAt: input.now.toISOString(),
    timeLimitSec: input.timeLimitSec ?? null,
    questionIds,
    optionOrder,
    answers: {},
    checked: [],
    marked: [],
    currentIndex: 0,
    finishedAt: null,
    ...(input.returnTo ? { returnTo: input.returnTo } : {}),
  }
}

const sortedUnique = (ids: readonly string[]) => [...new Set(ids)].sort()

/** Records the selection for a question. Ignored for unknown questions, checked ones or finished sessions. */
export function setAnswer(session: QuizSession, questionId: string, selected: readonly string[]): QuizSession {
  if (session.finishedAt || !session.optionOrder[questionId] || session.checked.includes(questionId)) {
    return session
  }
  const valid = sortedUnique(selected).filter((id) => session.optionOrder[questionId].includes(id))
  return { ...session, answers: { ...session.answers, [questionId]: valid } }
}

/** Practice mode: locks the answer so feedback can be shown. */
export function checkAnswer(session: QuizSession, questionId: string): QuizSession {
  if (session.finishedAt || !session.answers[questionId]?.length || session.checked.includes(questionId)) {
    return session
  }
  return { ...session, checked: [...session.checked, questionId] }
}

export function toggleMarked(session: QuizSession, questionId: string): QuizSession {
  if (!session.optionOrder[questionId]) return session
  const marked = session.marked.includes(questionId)
    ? session.marked.filter((id) => id !== questionId)
    : [...session.marked, questionId]
  return { ...session, marked }
}

export function goTo(session: QuizSession, index: number): QuizSession {
  const max = session.questionIds.length - 1
  return { ...session, currentIndex: Math.min(Math.max(0, Math.floor(index)), Math.max(0, max)) }
}

export interface FinishedSession {
  session: QuizSession
  result: ScoreResult
  summary: SessionSummary
}

export function finishSession(session: QuizSession, questions: readonly Question[], now: Date): FinishedSession {
  const byId = new Map(questions.map((q) => [q.questionId, q]))
  const inSession = session.questionIds.flatMap((id) => {
    const q = byId.get(id)
    return q ? [q] : []
  })
  const finished: QuizSession = { ...session, finishedAt: session.finishedAt ?? now.toISOString() }
  const result = scoreAnswers(inSession, session.answers)
  const summary: SessionSummary = {
    id: session.id,
    mode: session.mode,
    selection: session.selection,
    startedAt: session.startedAt,
    finishedAt: finished.finishedAt as string,
    total: result.total,
    answered: result.answered,
    correct: result.correct,
    percent: result.percent,
  }
  return { session: finished, result, summary }
}
