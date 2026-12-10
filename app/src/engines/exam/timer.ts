import type { QuizSession } from '../../types/progress'

/** Moment (ms since epoch) when the time limit ends; null when the exam has no limit. */
export function deadlineMs(session: Pick<QuizSession, 'startedAt' | 'timeLimitSec'>): number | null {
  if (session.timeLimitSec === null) return null
  return Date.parse(session.startedAt) + session.timeLimitSec * 1000
}

/**
 * Seconds left, or null without a limit. The timer is derived from the stored start time, so it keeps
 * running across reloads.
 */
export function remainingSec(session: Pick<QuizSession, 'startedAt' | 'timeLimitSec'>, nowMs: number): number | null {
  const end = deadlineMs(session)
  return end === null ? null : Math.max(0, Math.ceil((end - nowMs) / 1000))
}

export function elapsedSec(session: Pick<QuizSession, 'startedAt' | 'finishedAt'>, nowMs: number): number {
  const end = session.finishedAt ? Date.parse(session.finishedAt) : nowMs
  return Math.max(0, Math.floor((end - Date.parse(session.startedAt)) / 1000))
}

export function isExpired(session: Pick<QuizSession, 'startedAt' | 'timeLimitSec' | 'finishedAt'>, nowMs: number): boolean {
  if (session.finishedAt) return false
  const end = deadlineMs(session)
  return end !== null && nowMs >= end
}
