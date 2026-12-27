import type { QuestionStats, SelectionMode } from '../../types/progress'
import type { Question } from '../../types/question'
import { createRng, shuffle } from './rng'

export interface SelectionOptions {
  mode: SelectionMode
  /** Required for mode 'domain'. */
  domainId?: string
  /** Competency (task) id; required for mode 'competency'. */
  taskId?: string
  /** Required for mode 'assigned'. */
  questionIds?: readonly string[]
  /** Maximum number of questions; capped by availability. */
  count: number
  seed: number
  stats?: Readonly<Record<string, QuestionStats>>
  favorites?: readonly string[]
}

/** Smart-review priority: wrong last time > never answered > not yet mastered > mastered. */
function smartPriority(stats: QuestionStats | undefined): number {
  if (!stats) return 2
  if (!stats.lastCorrect) return 3
  return stats.consecutiveCorrect >= 2 ? 0 : 1
}

function pool(bank: readonly Question[], o: SelectionOptions): Question[] {
  const stats = o.stats ?? {}
  switch (o.mode) {
    case 'all':
    case 'smart-review':
      return bank.slice()
    case 'domain':
      return bank.filter((q) => q.domainId === o.domainId)
    case 'competency':
      return bank.filter((q) => q.taskId !== null && q.taskId === o.taskId)
    case 'never-answered':
      return bank.filter((q) => !stats[q.questionId])
    case 'incorrect':
      return bank.filter((q) => stats[q.questionId]?.lastCorrect === false)
    case 'assigned':
      return bank.filter((q) => o.questionIds?.includes(q.questionId))
    case 'favorites': {
      const fav = new Set(o.favorites ?? [])
      return bank.filter((q) => fav.has(q.questionId))
    }
  }
}

/** Number of questions a selection can supply (used to cap the requested count). */
export function availableCount(bank: readonly Question[], o: Omit<SelectionOptions, 'count' | 'seed'>): number {
  return new Set(pool(bank, { ...o, count: 0, seed: 0 }).map((q) => q.questionId)).size
}

/**
 * Selects questions for a session. Deterministic for a given seed, never returns the same
 * questionId twice, and returns fewer than `count` when the pool is smaller.
 */
export function selectQuestions(bank: readonly Question[], o: SelectionOptions): Question[] {
  const rng = createRng(o.seed)
  const seen = new Set<string>()
  const unique = pool(bank, o).filter((q) => {
    if (seen.has(q.questionId)) return false
    seen.add(q.questionId)
    return true
  })
  const shuffled = shuffle(unique, rng)
  const count = Math.max(0, Math.floor(o.count))
  if (o.mode !== 'smart-review') return shuffled.slice(0, count)
  const stats = o.stats ?? {}
  // Stable sort keeps the seeded random order inside each priority tier.
  return shuffled
    .map((q, i) => ({ q, i, p: smartPriority(stats[q.questionId]) }))
    .sort((a, b) => b.p - a.p || a.i - b.i)
    .slice(0, count)
    .map((x) => x.q)
}

/** Returns the question with options in shuffled order. Option ids are preserved. */
export function shuffleOptions(question: Question, seed: number): Question {
  return { ...question, options: shuffle(question.options, createRng(seed)) }
}
