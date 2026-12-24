import type { ExamDomainResult, ExamRecord, ExamsState, QuizSession, SessionSummary } from '../../types/progress'
import type { Question } from '../../types/question'
import { createSession, finishSession } from '../quiz'
import { isAnswerCorrect, scoreByDomain, type ScoreResult } from '../scoring'
import { deadlineMs, isExpired } from './timer'

export type DurationSource = 'official' | 'user'

export interface StartExamInput {
  id: string
  certId: string
  questions: readonly Question[]
  seed: number
  now: Date
  /** null starts an exam without time limit (elapsed time only). */
  durationSec: number | null
}

/** A simulator exam is a 'mock' session over a weighted selection, so the quiz engine rules apply. */
export function startExam(input: StartExamInput): QuizSession {
  return createSession({
    id: input.id,
    certId: input.certId,
    mode: 'mock',
    selection: 'all',
    questions: input.questions,
    seed: input.seed,
    now: input.now,
    timeLimitSec: input.durationSec,
  })
}

export interface FinishedExam {
  session: QuizSession
  result: ScoreResult
  summary: SessionSummary
  record: ExamRecord
}

/**
 * Finishes an exam. When the time limit already ended, the exam is closed at the deadline (not at `now`)
 * and flagged as auto-finished.
 */
export function finishExam(
  session: QuizSession,
  questions: readonly Question[],
  now: Date,
  durationSource: DurationSource | null,
): FinishedExam {
  const end = deadlineMs(session)
  const closedAt = end !== null && now.getTime() >= end ? new Date(end) : now
  const auto = closedAt !== now
  const { session: done, result, summary } = finishSession(session, questions, closedAt)
  const inExam = new Set(session.questionIds)
  const byDomain: ExamDomainResult[] = scoreByDomain(
    questions.filter((q) => inExam.has(q.questionId)),
    session.answers,
  ).map((d) => ({ domainId: d.domainId, total: d.total, correct: d.correct, percent: d.percent }))
  const record: ExamRecord = {
    id: session.id,
    startedAt: session.startedAt,
    finishedAt: done.finishedAt as string,
    durationSec: session.timeLimitSec,
    durationSource: session.timeLimitSec === null ? null : durationSource,
    autoFinished: auto,
    total: result.total,
    answered: result.answered,
    correct: result.correct,
    percent: result.percent,
    byDomain,
  }
  return { session: done, result, summary, record }
}

/** Closes the exam when its time ran out; returns null while it is still running or already finished. */
export function autoFinishIfExpired(
  session: QuizSession,
  questions: readonly Question[],
  now: Date,
  durationSource: DurationSource | null,
): FinishedExam | null {
  return isExpired(session, now.getTime()) ? finishExam(session, questions, now, durationSource) : null
}

/** Folds a finished exam into the exam history and, through the caller, the shared progress. */
export function recordFinishedExam(state: ExamsState, finished: FinishedExam): ExamsState {
  return {
    ...state,
    active: finished.session,
    history: [...state.history.filter((h) => h.id !== finished.record.id), finished.record],
  }
}

export interface ReviewItem {
  question: Question
  selected: string[]
  answered: boolean
  correct: boolean
  marked: boolean
}

/** Per-question review in exam order. */
export function reviewExam(session: QuizSession, questions: readonly Question[]): ReviewItem[] {
  const byId = new Map(questions.map((q) => [q.questionId, q]))
  return session.questionIds.flatMap((id) => {
    const question = byId.get(id)
    if (!question) return []
    const selected = session.answers[id] ?? []
    return [
      {
        question,
        selected,
        answered: selected.length > 0,
        correct: selected.length > 0 && isAnswerCorrect(question, selected),
        marked: session.marked.includes(id),
      },
    ]
  })
}
