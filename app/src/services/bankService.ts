import { request } from '../courses/http'
import type { BankFile, BankLifecycle, CatalogBank, CatalogCounts, Question } from '../types/question'

export interface LoadedBank {
  certificationId: string
  contentVersion: string
  /** Bank id; null when the bank does not declare it. */
  bankId: string | null
  /** Content language of the bank. Spanish-first: defaults to `es`. */
  language: string
  bankVersion: string | null
  lifecycle: 'ACTIVE'
  questions: Question[]
  /** Records dropped by the runtime shape check. */
  skipped: number
}

type FetchLike = (input: string) => Promise<Pick<Response, 'ok' | 'status' | 'json'>>

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string')

/** Runtime shape check for one bank record (data is untrusted at this boundary). */
export function isQuestion(v: unknown): v is Question {
  if (!isRecord(v)) return false
  if (typeof v.questionId !== 'string' || v.questionId === '') return false
  if (typeof v.certificationId !== 'string') return false
  if (v.domainId !== null && typeof v.domainId !== 'string') return false
  if (v.taskId !== null && typeof v.taskId !== 'string') return false
  if (typeof v.question !== 'string' || v.question === '') return false
  if (v.questionType !== 'single' && v.questionType !== 'multiple') return false
  if (v.explanation !== null && typeof v.explanation !== 'string') return false
  if (!isStringArray(v.services) || !isStringArray(v.enablerIds)) return false
  if (!Array.isArray(v.options) || v.options.length < 2) return false
  const ids = new Set<string>()
  for (const o of v.options) {
    if (!isRecord(o) || typeof o.id !== 'string' || typeof o.text !== 'string') return false
    ids.add(o.id)
  }
  if (ids.size !== v.options.length) return false
  if (!isStringArray(v.correctAnswers) || v.correctAnswers.length === 0) return false
  if (!v.correctAnswers.every((a) => ids.has(a))) return false
  if ((v.questionType === 'single') !== (v.correctAnswers.length === 1)) return false
  return true
}

const LIFECYCLES: readonly BankLifecycle[] = ['ACTIVE', 'INACTIVE', 'ARCHIVED', 'QUARANTINE']
const DEFAULT_LANGUAGE = 'es'

const optString = (v: unknown, name: string): string | null => {
  if (v === undefined || v === null) return null
  if (typeof v !== 'string' || v === '') throw new Error(`Formato de banco inválido: ${name}`)
  return v
}

/**
 * Validates a bank envelope and its records. Only lifecycle ACTIVE is accepted: a bank that declares any other
 * state (INACTIVE, ARCHIVED, QUARANTINE, or an unknown value) is rejected at this boundary.
 */
export function parseBank(raw: unknown, expectedCertId?: string): LoadedBank {
  if (!isRecord(raw) || !Array.isArray(raw.questions)) {
    throw new Error('Formato de banco inválido')
  }
  if (typeof raw.certificationId !== 'string') {
    throw new Error('Formato de banco inválido')
  }
  if (expectedCertId !== undefined && raw.certificationId !== expectedCertId) {
    throw new Error('El banco no corresponde a la certificación solicitada')
  }
  if (raw.lifecycle !== undefined) {
    if (typeof raw.lifecycle !== 'string' || !LIFECYCLES.includes(raw.lifecycle as BankLifecycle)) {
      throw new Error('Formato de banco inválido: ciclo de vida desconocido')
    }
    if (raw.lifecycle !== 'ACTIVE') {
      throw new Error('El banco no está activo')
    }
  }
  const seen = new Set<string>()
  const questions: Question[] = []
  let skipped = 0
  for (const q of raw.questions as unknown[]) {
    if (isQuestion(q) && !seen.has(q.questionId) && q.certificationId === raw.certificationId) {
      seen.add(q.questionId)
      questions.push(q)
    } else {
      skipped += 1
    }
  }
  return {
    certificationId: raw.certificationId,
    contentVersion: typeof raw.contentVersion === 'string' ? raw.contentVersion : 'unknown',
    bankId: optString(raw.bankId, 'bankId'),
    language: optString(raw.language, 'language') ?? DEFAULT_LANGUAGE,
    bankVersion: optString(raw.bankVersion, 'bankVersion'),
    lifecycle: 'ACTIVE',
    questions,
    skipped,
  }
}

const dataUrl = (name: string) => `${import.meta.env.BASE_URL}data/${name}.json`

async function getJson(name: string, fetchFn: FetchLike): Promise<unknown> {
  const res = await fetchFn(dataUrl(name))
  if (!res.ok) throw new Error(`No se pudo cargar ${name} (HTTP ${res.status})`)
  return res.json()
}

/** Loads the active bank of a certification from the API, which only answers to people who bought it. */
export async function loadBank(
  bankId: string,
  certId: string,
  getFn: (path: string) => Promise<unknown> = request,
): Promise<LoadedBank> {
  const bank = parseBank(await getFn(`/api/practice/${encodeURIComponent(certId)}/bank`), certId)
  if (bank.bankId !== null && bank.bankId !== bankId) {
    throw new Error('El banco no corresponde al identificador solicitado')
  }
  return bank
}

const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0

function parseCountMap(v: unknown): Record<string, number> {
  const out: Record<string, number> = {}
  if (!isRecord(v)) return out
  for (const [k, n] of Object.entries(v)) if (isCount(n)) out[k] = n
  return out
}

function parseCatalogBank(v: unknown): CatalogBank | null {
  if (!isRecord(v)) return null
  if (typeof v.bankId !== 'string' || v.bankId === '') return null
  if (typeof v.version !== 'string' || v.version === '') return null
  if (typeof v.lifecycle !== 'string' || !LIFECYCLES.includes(v.lifecycle as BankLifecycle)) return null
  if (!isCount(v.total)) return null
  const language = typeof v.language === 'string' && v.language !== '' ? v.language : DEFAULT_LANGUAGE
  return { bankId: v.bankId, language, version: v.version, lifecycle: v.lifecycle as BankLifecycle, total: v.total }
}

/**
 * Validates catalog-counts.json (untrusted). Entries that are not ACTIVE banks are dropped, and `total` is
 * recomputed from the ACTIVE banks, so deactivated banks are never counted. A certification without a valid
 * entry is absent from the result (callers treat a missing certification as 0 active questions).
 */
export function parseCatalogCounts(raw: unknown): CatalogCounts {
  if (!isRecord(raw) || !isRecord(raw.certifications)) {
    throw new Error('Formato de conteos inválido')
  }
  const certifications: CatalogCounts['certifications'] = {}
  for (const [certId, entry] of Object.entries(raw.certifications)) {
    if (!isRecord(entry)) continue
    const banks = (Array.isArray(entry.banks) ? entry.banks : [])
      .map(parseCatalogBank)
      .filter((b): b is CatalogBank => b !== null && b.lifecycle === 'ACTIVE')
    const total = banks.reduce((n, b) => n + b.total, 0)
    certifications[certId] = {
      total,
      byDomain: total > 0 ? parseCountMap(entry.byDomain) : {},
      byType: total > 0 ? parseCountMap(entry.byType) : {},
      banks,
    }
  }
  return { certifications }
}

export async function loadCatalogCounts(fetchFn: FetchLike = (u) => fetch(u)): Promise<CatalogCounts> {
  return parseCatalogCounts(await getJson('catalog-counts', fetchFn))
}

export type { BankFile }