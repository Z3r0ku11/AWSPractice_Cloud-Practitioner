import {
  STORAGE_VERSION,
  type ExamDomainResult,
  type ExamRecord,
  type ExamsState,
  type FlashcardEntry,
  type FlashcardsState,
  type Progress,
  type QuestionStats,
  type QuizSession,
  type SessionSummary,
  type Settings,
} from '../types/progress'

/** Namespace for data shared by all certifications (e.g. theme). */
export const GLOBAL_ID = 'global'

type Kind = 'progress' | 'session' | 'favorites' | 'settings' | 'exams' | 'flashcards' | 'language' | 'legacy'

/**
 * Bank scope of a result: `<bankId>@<version>`. Results of a new (ACTIVE) bank live under
 * `cph:v1:<certId>:<bankId>@<version>:<kind>`. Without a scope the key is the legacy
 * `cph:v1:<certId>:<kind>`, which holds results of the previous (inactive) banks and is never written by
 * the pages of the new banks.
 */
export type Scope = string | null | undefined

const SCOPE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*@[A-Za-z0-9][A-Za-z0-9._-]*$/
export const isScope = (v: unknown): v is string => typeof v === 'string' && SCOPE_PATTERN.test(v)

export const storageKey = (certId: string, kind: Kind, scope?: Scope) =>
  scope ? `cph:v1:${certId}:${scope}:${kind}` : `cph:v1:${certId}:${kind}`

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string')
const isIso = (v: unknown): v is string => typeof v === 'string' && !Number.isNaN(Date.parse(v))
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0

function getStorage(storage?: Storage): Storage | null {
  if (storage) return storage
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

function readJson(key: string, storage?: Storage): unknown {
  const s = getStorage(storage)
  if (!s) return undefined
  try {
    const raw = s.getItem(key)
    return raw === null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}

function writeJson(key: string, value: unknown, storage?: Storage): boolean {
  const s = getStorage(storage)
  if (!s) return false
  try {
    s.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

/* ---------- validators (untrusted data: LocalStorage and import files) ---------- */

function parseStats(v: unknown): QuestionStats | null {
  if (!isRecord(v)) return null
  if (!isCount(v.attempts) || !isCount(v.correct) || !isCount(v.consecutiveCorrect)) return null
  if (typeof v.lastCorrect !== 'boolean' || !isIso(v.lastAnsweredAt)) return null
  if (v.correct > v.attempts || v.consecutiveCorrect > v.correct) return null
  return {
    attempts: v.attempts,
    correct: v.correct,
    consecutiveCorrect: v.consecutiveCorrect,
    lastCorrect: v.lastCorrect,
    lastAnsweredAt: v.lastAnsweredAt,
  }
}

function parseSummary(v: unknown): SessionSummary | null {
  if (!isRecord(v)) return null
  if (typeof v.id !== 'string') return null
  if (v.mode !== 'practice' && v.mode !== 'mock') return null
  if (typeof v.selection !== 'string') return null
  if (!isIso(v.startedAt) || !isIso(v.finishedAt)) return null
  if (!isCount(v.total) || !isCount(v.answered) || !isCount(v.correct)) return null
  if (v.percent !== null && typeof v.percent !== 'number') return null
  return v as unknown as SessionSummary
}

export function emptyProgress(certId: string): Progress {
  return { version: STORAGE_VERSION, certId, stats: {}, history: [] }
}

export function parseProgress(v: unknown, certId: string): Progress | null {
  if (!isRecord(v) || v.version !== STORAGE_VERSION || v.certId !== certId) return null
  if (!isRecord(v.stats) || !Array.isArray(v.history)) return null
  const stats: Record<string, QuestionStats> = {}
  for (const [id, raw] of Object.entries(v.stats)) {
    const s = parseStats(raw)
    if (!s) return null
    stats[id] = s
  }
  const history: SessionSummary[] = []
  for (const raw of v.history) {
    const h = parseSummary(raw)
    if (!h) return null
    history.push(h)
  }
  return { version: STORAGE_VERSION, certId, stats, history }
}

export function parseSession(v: unknown, certId: string): QuizSession | null {
  if (!isRecord(v) || v.version !== STORAGE_VERSION || v.certId !== certId) return null
  if (typeof v.id !== 'string' || typeof v.selection !== 'string') return null
  if (v.mode !== 'practice' && v.mode !== 'mock') return null
  if (typeof v.seed !== 'number' || !isIso(v.startedAt)) return null
  if (v.timeLimitSec !== null && !isCount(v.timeLimitSec)) return null
  if (!isStringArray(v.questionIds) || !isStringArray(v.checked) || !isStringArray(v.marked)) {
    return null
  }
  if (!isCount(v.currentIndex) || v.currentIndex >= Math.max(1, v.questionIds.length)) return null
  if (v.finishedAt !== null && !isIso(v.finishedAt)) return null
  if (!isRecord(v.optionOrder) || !isRecord(v.answers)) return null
  for (const val of Object.values(v.optionOrder)) if (!isStringArray(val)) return null
  for (const val of Object.values(v.answers)) if (!isStringArray(val)) return null
  return v as unknown as QuizSession
}

const isPercent = (v: unknown): v is number | null => v === null || (typeof v === 'number' && v >= 0 && v <= 100)
const isCountOrNull = (v: unknown): v is number | null => v === null || isCount(v)

function parseDomainResult(v: unknown): ExamDomainResult | null {
  if (!isRecord(v)) return null
  if (v.domainId !== null && typeof v.domainId !== 'string') return null
  if (!isCount(v.total) || !isCount(v.correct) || v.correct > v.total || !isPercent(v.percent)) return null
  return { domainId: v.domainId, total: v.total, correct: v.correct, percent: v.percent }
}

function parseExamRecord(v: unknown): ExamRecord | null {
  if (!isRecord(v) || typeof v.id !== 'string') return null
  if (!isIso(v.startedAt) || !isIso(v.finishedAt)) return null
  if (!isCountOrNull(v.durationSec)) return null
  if (v.durationSource !== null && v.durationSource !== 'official' && v.durationSource !== 'user') return null
  if (typeof v.autoFinished !== 'boolean') return null
  if (!isCount(v.total) || !isCount(v.answered) || !isCount(v.correct) || !isPercent(v.percent)) return null
  if (!Array.isArray(v.byDomain)) return null
  const byDomain: ExamDomainResult[] = []
  for (const raw of v.byDomain) {
    const d = parseDomainResult(raw)
    if (!d) return null
    byDomain.push(d)
  }
  return {
    id: v.id,
    startedAt: v.startedAt,
    finishedAt: v.finishedAt,
    durationSec: v.durationSec,
    durationSource: v.durationSource,
    autoFinished: v.autoFinished,
    total: v.total,
    answered: v.answered,
    correct: v.correct,
    percent: v.percent,
    byDomain,
  }
}

export function emptyExams(certId: string): ExamsState {
  return { version: STORAGE_VERSION, certId, active: null, durationSource: null, history: [] }
}

export function parseExams(v: unknown, certId: string): ExamsState | null {
  if (!isRecord(v) || v.version !== STORAGE_VERSION || v.certId !== certId) return null
  if (!Array.isArray(v.history)) return null
  const history: ExamRecord[] = []
  for (const raw of v.history) {
    const r = parseExamRecord(raw)
    if (!r) return null
    history.push(r)
  }
  const hasActive = v.active !== null && v.active !== undefined
  const active = hasActive ? parseSession(v.active, certId) : null
  if (hasActive && !active) return null
  const durationSource = v.durationSource === 'official' || v.durationSource === 'user' ? v.durationSource : null
  return { version: STORAGE_VERSION, certId, active, durationSource, history }
}

function parseFlashcardEntry(v: unknown): FlashcardEntry | null {
  if (!isRecord(v)) return null
  if (v.status !== 'pending' && v.status !== 'learned') return null
  if (typeof v.hard !== 'boolean' || !isIso(v.updatedAt)) return null
  return { status: v.status, hard: v.hard, updatedAt: v.updatedAt }
}

export function emptyFlashcards(certId: string): FlashcardsState {
  return { version: STORAGE_VERSION, certId, cards: {} }
}

export function parseFlashcards(v: unknown, certId: string): FlashcardsState | null {
  if (!isRecord(v) || v.version !== STORAGE_VERSION || v.certId !== certId || !isRecord(v.cards)) return null
  const cards: Record<string, FlashcardEntry> = {}
  for (const [id, raw] of Object.entries(v.cards)) {
    const c = parseFlashcardEntry(raw)
    if (!c) return null
    cards[id] = c
  }
  return { version: STORAGE_VERSION, certId, cards }
}

export function parseSettings(v: unknown): Settings | null {
  if (!isRecord(v)) return null
  if (v.theme !== 'light' && v.theme !== 'dark' && v.theme !== 'system') return null
  return { theme: v.theme }
}

/* ---------- per-certification accessors (corrupt data falls back to defaults) ---------- */

export function loadProgress(certId: string, storage?: Storage, scope?: Scope): Progress {
  return parseProgress(readJson(storageKey(certId, 'progress', scope), storage), certId) ?? emptyProgress(certId)
}

export function saveProgress(progress: Progress, storage?: Storage, scope?: Scope): boolean {
  return writeJson(storageKey(progress.certId, 'progress', scope), progress, storage)
}

export function loadSession(certId: string, storage?: Storage, scope?: Scope): QuizSession | null {
  return parseSession(readJson(storageKey(certId, 'session', scope), storage), certId)
}

export function saveSession(session: QuizSession, storage?: Storage, scope?: Scope): boolean {
  return writeJson(storageKey(session.certId, 'session', scope), session, storage)
}

export function clearSession(certId: string, storage?: Storage, scope?: Scope): void {
  try {
    getStorage(storage)?.removeItem(storageKey(certId, 'session', scope))
  } catch {
    /* storage unavailable */
  }
}

export function loadFavorites(certId: string, storage?: Storage, scope?: Scope): string[] {
  const v = readJson(storageKey(certId, 'favorites', scope), storage)
  return isStringArray(v) ? v : []
}

export function saveFavorites(certId: string, favorites: string[], storage?: Storage, scope?: Scope): boolean {
  return writeJson(storageKey(certId, 'favorites', scope), favorites, storage)
}

export function loadExams(certId: string, storage?: Storage, scope?: Scope): ExamsState {
  return parseExams(readJson(storageKey(certId, 'exams', scope), storage), certId) ?? emptyExams(certId)
}

export function saveExams(state: ExamsState, storage?: Storage, scope?: Scope): boolean {
  return writeJson(storageKey(state.certId, 'exams', scope), state, storage)
}

export function loadFlashcards(certId: string, storage?: Storage, scope?: Scope): FlashcardsState {
  return parseFlashcards(readJson(storageKey(certId, 'flashcards', scope), storage), certId) ?? emptyFlashcards(certId)
}

export function saveFlashcards(state: FlashcardsState, storage?: Storage, scope?: Scope): boolean {
  return writeJson(storageKey(state.certId, 'flashcards', scope), state, storage)
}
const DEFAULT_SETTINGS: Settings = { theme: 'system' }

export function loadSettings(certId: string = GLOBAL_ID, storage?: Storage): Settings {
  return parseSettings(readJson(storageKey(certId, 'settings'), storage)) ?? { ...DEFAULT_SETTINGS }
}

export function saveSettings(settings: Settings, certId: string = GLOBAL_ID, storage?: Storage): boolean {
  return writeJson(storageKey(certId, 'settings'), settings, storage)
}

/** Content-language preference (global). Unknown values fall back to "original". */
export function loadLanguage(storage?: Storage): 'original' | 'es-419' {
  const v = readJson(storageKey(GLOBAL_ID, 'language'), storage)
  return v === 'es-419' ? 'es-419' : 'original'
}
export function saveLanguage(language: 'original' | 'es-419', storage?: Storage): boolean {
  return writeJson(storageKey(GLOBAL_ID, 'language'), language, storage)
}
/* ---------- export / import ---------- */

export const EXPORT_APP = 'certification-practice-hub'

export interface ExportFile {
  app: typeof EXPORT_APP
  version: typeof STORAGE_VERSION
  certId: string
  /** Bank scope (`<bankId>@<version>`) the progress belongs to; null for legacy (pre-Sprint 03) data. */
  bank: string | null
  exportedAt: string
  progress: Progress
  favorites: string[]
}

export function exportProgress(certId: string, storage?: Storage, now: Date = new Date(), scope?: Scope): string {
  const file: ExportFile = {
    app: EXPORT_APP,
    version: STORAGE_VERSION,
    certId,
    bank: scope ?? null,
    exportedAt: now.toISOString(),
    progress: loadProgress(certId, storage, scope),
    favorites: loadFavorites(certId, storage, scope),
  }
  return JSON.stringify(file, null, 2)
}

export type ImportResult =
  | { ok: true; certId: string }
  | { ok: false; error: string }

/**
 * Validates an export file and, only when everything is valid, writes it to the namespace of the
 * certification named in the file. Nothing is written for a rejected file.
 * Pass `expectedCertId` to reject files from another certification. Pass `scope` to import into the new bank:
 * the file must declare the same bank, so legacy exports never mix into the statistics of a new bank.
 */
export function importProgress(text: string, expectedCertId?: string, storage?: Storage, scope?: Scope): ImportResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: 'El archivo no es JSON válido' }
  }
  if (!isRecord(raw) || raw.app !== EXPORT_APP) {
    return { ok: false, error: 'El archivo no es una exportación de Certification Practice Hub' }
  }
  if (raw.version !== STORAGE_VERSION) {
    return { ok: false, error: 'Versión de exportación no soportada' }
  }
  if (typeof raw.certId !== 'string' || raw.certId === '' || raw.certId === GLOBAL_ID) {
    return { ok: false, error: 'Certificación inválida en el archivo' }
  }
  if (expectedCertId !== undefined && raw.certId !== expectedCertId) {
    return { ok: false, error: 'El archivo pertenece a otra certificación' }
  }
  const fileBank = raw.bank === undefined || raw.bank === null ? null : raw.bank
  if (fileBank !== null && !isScope(fileBank)) return { ok: false, error: 'Banco inválido en el archivo' }
  if (fileBank !== (scope ?? null)) {
    return { ok: false, error: 'El archivo pertenece a otro banco de preguntas' }
  }
  const progress = parseProgress(raw.progress, raw.certId)
  if (!progress) return { ok: false, error: 'El progreso del archivo tiene un formato inválido' }
  if (!isStringArray(raw.favorites)) {
    return { ok: false, error: 'Los favoritos del archivo tienen un formato inválido' }
  }
  const okProgress = saveProgress(progress, storage, scope)
  const okFav = saveFavorites(raw.certId, raw.favorites, storage, scope)
  if (!okProgress || !okFav) return { ok: false, error: 'No se pudo guardar en el navegador' }
  return { ok: true, certId: raw.certId }
}

/* ---------- legacy results (previous, inactive banks) ---------- */

/** Bank tag given to results stored under the unscoped keys ``cph:v1:<certId>:<kind>``. */
export const LEGACY_BANK = 'legacy'
/** Label shown in the UI for legacy results. */
export const LEGACY_BANK_LABEL = 'Banco anterior (inactivo)'

export interface LegacyEntry {
  bank: typeof LEGACY_BANK
  /** The unscoped progress key holds a valid value. */
  progress: boolean
  /** The unscoped exams key holds a valid value. */
  exams: boolean
  sessions: number
  examRecords: number
}

export interface LegacyIndex {
  version: typeof STORAGE_VERSION
  bank: typeof LEGACY_BANK
  certs: Record<string, LegacyEntry>
}

/**
 * Tags the unscoped (legacy) progress and exams of each certification as bank "legacy". The original keys are
 * neither modified nor deleted; the tag lives in ``cph:v1:global:legacy``. Malformed entries are ignored (they
 * count as absent), so untrusted LocalStorage content never reaches the UI.
 */
export function migrateLegacy(certIds: readonly string[], storage?: Storage): LegacyIndex {
  const certs: Record<string, LegacyEntry> = {}
  for (const id of certIds) {
    const progress = parseProgress(readJson(storageKey(id, 'progress'), storage), id)
    const exams = parseExams(readJson(storageKey(id, 'exams'), storage), id)
    if (!progress && !exams) continue
    certs[id] = {
      bank: LEGACY_BANK,
      progress: progress !== null,
      exams: exams !== null,
      sessions: progress?.history.length ?? 0,
      examRecords: exams?.history.length ?? 0,
    }
  }
  const index: LegacyIndex = { version: STORAGE_VERSION, bank: LEGACY_BANK, certs }
  writeJson(storageKey(GLOBAL_ID, 'legacy'), index, storage)
  return index
}

/** Validated legacy index; an absent or malformed value yields an empty index. */
export function loadLegacyIndex(storage?: Storage): LegacyIndex {
  const v = readJson(storageKey(GLOBAL_ID, 'legacy'), storage)
  const empty: LegacyIndex = { version: STORAGE_VERSION, bank: LEGACY_BANK, certs: {} }
  if (!isRecord(v) || v.version !== STORAGE_VERSION || v.bank !== LEGACY_BANK || !isRecord(v.certs)) return empty
  const certs: Record<string, LegacyEntry> = {}
  for (const [id, raw] of Object.entries(v.certs)) {
    if (!isRecord(raw) || raw.bank !== LEGACY_BANK) continue
    if (typeof raw.progress !== 'boolean' || typeof raw.exams !== 'boolean') continue
    if (!isCount(raw.sessions) || !isCount(raw.examRecords)) continue
    certs[id] = { bank: LEGACY_BANK, progress: raw.progress, exams: raw.exams, sessions: raw.sessions, examRecords: raw.examRecords }
  }
  return { version: STORAGE_VERSION, bank: LEGACY_BANK, certs }
}