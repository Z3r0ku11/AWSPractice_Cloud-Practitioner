import type { DomainConfig } from '../../certifications/types'
import type { QuestionStats } from '../../types/progress'
import type { Question } from '../../types/question'
import { isAnswerCorrect } from '../scoring'

/** Consecutive correct answers needed to consider a question mastered. */
export const MASTERY_STREAK = 2

/** Pseudo domain key for questions whose source states no domain. */
export const NO_DOMAIN = 'sin-dominio'

export type StatsMap = Readonly<Record<string, QuestionStats>>

/**
 * Updates stats for answered questions. Unanswered questions are not recorded. Returns a new map.
 */
export function applyAnswersToStats(
  stats: StatsMap,
  questions: readonly Question[],
  answers: Readonly<Record<string, readonly string[]>>,
  now: Date,
): Record<string, QuestionStats> {
  const next: Record<string, QuestionStats> = { ...stats }
  for (const q of questions) {
    const selected = answers[q.questionId]
    if (!selected || selected.length === 0) continue
    const ok = isAnswerCorrect(q, selected)
    const prev = next[q.questionId]
    next[q.questionId] = {
      attempts: (prev?.attempts ?? 0) + 1,
      correct: (prev?.correct ?? 0) + (ok ? 1 : 0),
      consecutiveCorrect: ok ? (prev?.consecutiveCorrect ?? 0) + 1 : 0,
      lastCorrect: ok,
      lastAnsweredAt: now.toISOString(),
    }
  }
  return next
}

/**
 * Metrics for a set of questions. Every ratio is a percent (0 to 100) or null.
 * "No data" (no recorded answer for the set) is null, never 0.
 *
 * - answered: questions with at least one recorded attempt.
 * - coverage: answered / total questions.
 * - performance: correct attempts / attempts (hit rate over all attempts).
 * - mastery: questions with MASTERY_STREAK consecutive correct answers / total questions.
 * - correct / incorrect: answered questions whose last attempt was correct / incorrect.
 * - toReview: questions whose last attempt was incorrect (same set as incorrect).
 */
export interface Metrics {
  total: number
  answered: number
  attempts: number
  coverage: number | null
  performance: number | null
  mastery: number | null
  correct: number | null
  incorrect: number | null
  toReview: number | null
}

export function computeMetrics(questions: readonly Question[], stats: StatsMap): Metrics {
  const total = questions.length
  let answered = 0
  let attempts = 0
  let correctAttempts = 0
  let lastCorrect = 0
  let lastIncorrect = 0
  let mastered = 0
  for (const q of questions) {
    const s = stats[q.questionId]
    if (!s || s.attempts === 0) continue
    answered += 1
    attempts += s.attempts
    correctAttempts += s.correct
    if (s.lastCorrect) lastCorrect += 1
    else lastIncorrect += 1
    if (s.consecutiveCorrect >= MASTERY_STREAK) mastered += 1
  }
  const hasData = answered > 0
  return {
    total,
    answered,
    attempts,
    coverage: hasData && total > 0 ? (answered / total) * 100 : null,
    performance: hasData ? (correctAttempts / attempts) * 100 : null,
    mastery: hasData && total > 0 ? (mastered / total) * 100 : null,
    correct: hasData ? lastCorrect : null,
    incorrect: hasData ? lastIncorrect : null,
    toReview: hasData ? lastIncorrect : null,
  }
}

export interface DomainMetrics {
  /** Domain id, or NO_DOMAIN for questions without a domain. */
  domainId: string
  name: string
  weightPercent: number | null
  metrics: Metrics
}

/** Metrics per configured domain (in config order), plus NO_DOMAIN when such questions exist. */
export function computeDomainMetrics(
  questions: readonly Question[],
  stats: StatsMap,
  domains: readonly DomainConfig[],
): DomainMetrics[] {
  const known = new Set(domains.map((d) => d.id))
  const out: DomainMetrics[] = domains.map((d) => ({
    domainId: d.id,
    name: d.name,
    weightPercent: d.weightPercent,
    metrics: computeMetrics(
      questions.filter((q) => q.domainId === d.id),
      stats,
    ),
  }))
  const rest = questions.filter((q) => q.domainId === null || !known.has(q.domainId))
  if (rest.length > 0) {
    out.push({
      domainId: NO_DOMAIN,
      name: 'Sin dominio',
      weightPercent: null,
      metrics: computeMetrics(rest, stats),
    })
  }
  return out
}

/** Domains with data ordered by lowest performance first. Domains without data are omitted. */
export function weakestDomains(domains: readonly DomainMetrics[], limit = 3): DomainMetrics[] {
  return domains
    .filter((d) => d.metrics.performance !== null && d.domainId !== NO_DOMAIN)
    .sort((a, b) => (a.metrics.performance as number) - (b.metrics.performance as number))
    .slice(0, Math.max(0, limit))
}
