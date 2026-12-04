import {
  STORAGE_VERSION,
  type Progress,
  type QuestionStats,
  type QuizSession,
  type SessionSummary,
  type Settings,
} from '../types/progress'

/** Namespace for data shared by all certifications (e.g. theme). */
export const GLOBAL_ID = 'global'

type Kind = 'progress' | 'session' | 'favorites' | 'settings'

export const storageKey = (certId: string, kind: Kind) => `cph:v1:${certId}:${kind}`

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

export function parseSettings(v: unknown): Settings | null {
  if (!isRecord(v)) return null
  if (v.theme !== 'light' && v.theme !== 'dark' && v.theme !== 'system') return null
  return { theme: v.theme }
}

/* ---------- per-certification accessors (corrupt data falls back to defaults) ---------- */

export function loadProgress(certId: string, storage?: Storage): Progress {
  return parseProgress(readJson(storageKey(certId, 'progress'), storage), certId) ?? emptyProgress(certId)
}

export function saveProgress(progress: Progress, storage?: Storage): boolean {
  return writeJson(storageKey(progress.certId, 'progress'), progress, storage)
}

export function loadSession(certId: string, storage?: Storage): QuizSession | null {
  return parseSession(readJson(storageKey(certId, 'session'), storage), certId)
}

export function saveSession(session: QuizSession, storage?: Storage): boolean {
  return writeJson(storageKey(session.certId, 'session'), session, storage)
}

export function clearSession(certId: string, storage?: Storage): void {
  try {
    getStorage(storage)?.removeItem(storageKey(certId, 'session'))
  } catch {
    /* storage unavailable */
  }
}

export function loadFavorites(certId: string, storage?: Storage): string[] {
  const v = readJson(storageKey(certId, 'favorites'), storage)
  return isStringArray(v) ? v : []
}

export function saveFavorites(certId: string, favorites: string[], storage?: Storage): boolean {
  return writeJson(storageKey(certId, 'favorites'), favorites, storage)
}

const DEFAULT_SETTINGS: Settings = { theme: 'system' }

export function loadSettings(certId: string = GLOBAL_ID, storage?: Storage): Settings {
  return parseSettings(readJson(storageKey(certId, 'settings'), storage)) ?? { ...DEFAULT_SETTINGS }
}

export function saveSettings(settings: Settings, certId: string = GLOBAL_ID, storage?: Storage): boolean {
  return writeJson(storageKey(certId, 'settings'), settings, storage)
}

/* ---------- export / import ---------- */

export const EXPORT_APP = 'certification-practice-hub'

export interface ExportFile {
  app: typeof EXPORT_APP
  version: typeof STORAGE_VERSION
  certId: string
  exportedAt: string
  progress: Progress
  favorites: string[]
}

export function exportProgress(certId: string, storage?: Storage, now: Date = new Date()): string {
  const file: ExportFile = {
    app: EXPORT_APP,
    version: STORAGE_VERSION,
    certId,
    exportedAt: now.toISOString(),
    progress: loadProgress(certId, storage),
    favorites: loadFavorites(certId, storage),
  }
  return JSON.stringify(file, null, 2)
}

export type ImportResult =
  | { ok: true; certId: string }
  | { ok: false; error: string }

/**
 * Validates an export file and, only when everything is valid, writes it to the namespace of the
 * certification named in the file. Nothing is written for a rejected file.
 * Pass `expectedCertId` to reject files from another certification.
 */
export function importProgress(text: string, expectedCertId?: string, storage?: Storage): ImportResult {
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
  const progress = parseProgress(raw.progress, raw.certId)
  if (!progress) return { ok: false, error: 'El progreso del archivo tiene un formato inválido' }
  if (!isStringArray(raw.favorites)) {
    return { ok: false, error: 'Los favoritos del archivo tienen un formato inválido' }
  }
  const okProgress = saveProgress(progress, storage)
  const okFav = saveFavorites(raw.certId, raw.favorites, storage)
  if (!okProgress || !okFav) return { ok: false, error: 'No se pudo guardar en el navegador' }
  return { ok: true, certId: raw.certId }
}
