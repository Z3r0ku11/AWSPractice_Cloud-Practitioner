import type { DomainConfig, EcoTask } from '../../certifications/types'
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

/* ---------- Sprint 02: ECO coverage, approach performance and gaps (the metrics above are unchanged) ---------- */

export interface TaskMetrics {
  taskId: string
  domainId: string
  title: string
  enablerCount: number
  metrics: Metrics
}

/** Metrics per ECO task, in ECO order. Tasks without bank questions have total 0 and null ratios. */
export function computeTaskMetrics(
  questions: readonly Question[],
  stats: StatsMap,
  tasks: readonly EcoTask[],
): TaskMetrics[] {
  return tasks.map((t) => ({
    taskId: t.id,
    domainId: t.domainId,
    title: t.title,
    enablerCount: t.enablerCount,
    metrics: computeMetrics(
      questions.filter((q) => q.taskId === t.id),
      stats,
    ),
  }))
}

export interface EcoCoverage {
  tasks: { total: number; withQuestions: number; answered: number }
  enablers: { total: number; withQuestions: number; answered: number }
  /** Tasks (percent) with at least one bank question; null when the certification defines no ECO tasks. */
  taskBankCoverage: number | null
  enablerBankCoverage: number | null
  /** Tasks (percent) with at least one answered question; null until the learner answers something. */
  taskAnsweredCoverage: number | null
  enablerAnsweredCoverage: number | null
  /** ECO task ids that have no bank question. */
  tasksWithoutQuestions: string[]
}

const enablerIdsOf = (t: EcoTask): string[] =>
  Array.from({ length: t.enablerCount }, (_, i) => `${t.id}-e${String(i + 1).padStart(2, '0')}`)

/**
 * Coverage of the ECO task/enabler matrix by the bank (what exists) and by the learner (what was answered).
 * Question ids outside the ECO list are ignored.
 */
export function computeEcoCoverage(
  questions: readonly Question[],
  stats: StatsMap,
  tasks: readonly EcoTask[],
): EcoCoverage {
  const taskIds = new Set(tasks.map((t) => t.id))
  const enablerIds = new Set(tasks.flatMap(enablerIdsOf))
  const taskWith = new Set<string>()
  const taskAnswered = new Set<string>()
  const enablerWith = new Set<string>()
  const enablerAnswered = new Set<string>()
  for (const q of questions) {
    const answered = (stats[q.questionId]?.attempts ?? 0) > 0
    if (q.taskId !== null && taskIds.has(q.taskId)) {
      taskWith.add(q.taskId)
      if (answered) taskAnswered.add(q.taskId)
    }
    for (const e of q.enablerIds) {
      if (!enablerIds.has(e)) continue
      enablerWith.add(e)
      if (answered) enablerAnswered.add(e)
    }
  }
  const anyAnswered = taskAnswered.size > 0 || enablerAnswered.size > 0
  const pct = (n: number, d: number): number | null => (d > 0 ? (n / d) * 100 : null)
  return {
    tasks: { total: taskIds.size, withQuestions: taskWith.size, answered: taskAnswered.size },
    enablers: { total: enablerIds.size, withQuestions: enablerWith.size, answered: enablerAnswered.size },
    taskBankCoverage: pct(taskWith.size, taskIds.size),
    enablerBankCoverage: pct(enablerWith.size, enablerIds.size),
    taskAnsweredCoverage: anyAnswered ? pct(taskAnswered.size, taskIds.size) : null,
    enablerAnsweredCoverage: anyAnswered ? pct(enablerAnswered.size, enablerIds.size) : null,
    tasksWithoutQuestions: tasks.filter((t) => !taskWith.has(t.id)).map((t) => t.id),
  }
}

export type ApproachKey = 'predictive' | 'adaptive' | 'hybrid' | 'none'

export interface ApproachMetrics {
  approach: ApproachKey
  metrics: Metrics
}

const APPROACH_ORDER: readonly ApproachKey[] = ['predictive', 'adaptive', 'hybrid', 'none']

/** Metrics per development approach. 'none' groups questions without an approach and is omitted when empty. */
export function computeApproachMetrics(questions: readonly Question[], stats: StatsMap): ApproachMetrics[] {
  return APPROACH_ORDER.map((approach) => ({
    approach,
    metrics: computeMetrics(
      questions.filter((q) => (q.developmentApproach ?? 'none') === approach),
      stats,
    ),
  })).filter((a) => a.approach !== 'none' || a.metrics.total > 0)
}

export interface KnowledgeGaps {
  /** Tasks with answers whose hit rate is under the threshold, lowest first. */
  weak: TaskMetrics[]
  /** Tasks that have questions but none answered yet. */
  unexplored: TaskMetrics[]
  /** Tasks the bank does not cover yet. */
  withoutQuestions: TaskMetrics[]
}

export const GAP_THRESHOLD = 70

export function knowledgeGaps(tasks: readonly TaskMetrics[], threshold = GAP_THRESHOLD, limit = 5): KnowledgeGaps {
  const weak = tasks
    .filter((t) => t.metrics.performance !== null && t.metrics.performance < threshold)
    .sort((a, b) => (a.metrics.performance as number) - (b.metrics.performance as number))
    .slice(0, Math.max(0, limit))
  return {
    weak,
    unexplored: tasks.filter((t) => t.metrics.total > 0 && t.metrics.answered === 0),
    withoutQuestions: tasks.filter((t) => t.metrics.total === 0),
  }
}