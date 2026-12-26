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
  /** The questions that a study session of a course assigns. */
  | 'assigned'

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
  /** The page of the course that opened the session, to go back to it. */
  returnTo?: string
}

export interface Settings {
  theme: 'light' | 'dark' | 'system'
}

/** Per-domain result of a finished simulator exam. */
export interface ExamDomainResult {
  domainId: string | null
  total: number
  correct: number
  /** null when the domain has no questions. */
  percent: number | null
}

/** One finished simulator exam (history under cph:v1:<certId>:exams). */
export interface ExamRecord {
  id: string
  startedAt: string
  finishedAt: string
  /** Time limit in seconds; null when the exam had no limit. */
  durationSec: number | null
  /** 'official' comes from the certification config, 'user' was chosen by the learner. null without limit. */
  durationSource: 'official' | 'user' | null
  autoFinished: boolean
  total: number
  answered: number
  correct: number
  /** Percent of correct answers over all questions; null when total is 0. Not an official score. */
  percent: number | null
  byDomain: ExamDomainResult[]
}

/** Value stored under cph:v1:<certId>:exams. */
export interface ExamsState {
  version: typeof STORAGE_VERSION
  certId: string
  /** Exam in progress or just finished, kept so the timer and answers survive a reload. */
  active: QuizSession | null
  /** Where the active exam's time limit came from; null when it has no limit. */
  durationSource: 'official' | 'user' | null
  history: ExamRecord[]
}

export type FlashcardStatus = 'pending' | 'learned'

export interface FlashcardEntry {
  status: FlashcardStatus
  hard: boolean
  updatedAt: string
}

/** Value stored under cph:v1:<certId>:flashcards. Keys are questionIds. */
export interface FlashcardsState {
  version: typeof STORAGE_VERSION
  certId: string
  cards: Record<string, FlashcardEntry>
}