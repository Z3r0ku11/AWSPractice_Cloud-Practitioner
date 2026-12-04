export const STORAGE_VERSION = 1

/** Per-question learning statistics. */
export interface QuestionStats {
  attempts: number
  correct: number
  consecutiveCorrect: number
  lastCorrect: boolean
  lastAnsweredAt: string
}

export type QuizMode = 'practice' | 'mock'

export type SelectionMode =
  | 'all'
  | 'domain'
  | 'competency'
  | 'never-answered'
  | 'incorrect'
  | 'favorites'
  | 'smart-review'

export interface SessionSummary {
  id: string
  mode: QuizMode
  selection: SelectionMode
  startedAt: string
  finishedAt: string
  total: number
  answered: number
  correct: number
  /** Percent of correct answers over total questions; null when total is 0. */
  percent: number | null
}

export interface Progress {
  version: typeof STORAGE_VERSION
  certId: string
  stats: Record<string, QuestionStats>
  history: SessionSummary[]
}

export interface QuizSession {
  version: typeof STORAGE_VERSION
  id: string
  certId: string
  mode: QuizMode
  selection: SelectionMode
  seed: number
  startedAt: string
  /** Optional time limit in seconds (mock mode). */
  timeLimitSec: number | null
  questionIds: string[]
  /** Option ids in display order, per question. Ids are never rewritten. */
  optionOrder: Record<string, string[]>
  /** Selected option ids per question. */
  answers: Record<string, string[]>
  /** Questions whose answer was checked (practice mode feedback). */
  checked: string[]
  /** Questions flagged for review. */
  marked: string[]
  currentIndex: number
  finishedAt: string | null
}

export interface Settings {
  theme: 'light' | 'dark' | 'system'
}
