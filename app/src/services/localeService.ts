import type { LoadedBank } from './bankService'
import type { Question } from '../types/question'

/** Display languages. "original" is the bank text as authored; "es-419" needs a complete static catalog. */
export type Language = 'original' | 'es-419'
export const LANGUAGES: readonly Language[] = ['original', 'es-419']
export const LANGUAGE_LABEL: Record<Language, string> = {
  original: 'Original',
  'es-419': 'Español (Latinoamérica)',
}

/**
 * Static catalog: app/public/data/i18n/es-419/<bankId>.json. Keys are the bank ids, so ids, correct answers,
 * option order and everything else of a Question stay untouched; only the three text fields are replaced.
 */
export interface LocaleEntry {
  question: string
  options: Record<string, string>
  explanation: string | null
}
export interface LocaleCatalog {
  certificationId: string
  language: 'es-419'
  questions: Record<string, LocaleEntry>
}

/** es-419 domain labels, per certification. Only used while the es-419 catalog of that certification is active. */
export const ES419_DOMAIN_NAMES: Record<string, Record<string, string>> = {
  'pmp-2026': { people: 'Personas', process: 'Procesos', 'business-environment': 'Entorno de negocio' },
}

type FetchLike = (input: string) => Promise<Pick<Response, 'ok' | 'status' | 'json'>>
const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const nonEmpty = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''

export function parseCatalog(raw: unknown, expectedCertId: string): LocaleCatalog | null {
  if (!isRecord(raw) || raw.language !== 'es-419' || raw.certificationId !== expectedCertId) return null
  if (!isRecord(raw.questions)) return null
  const questions: Record<string, LocaleEntry> = {}
  for (const [id, e] of Object.entries(raw.questions)) {
    if (!isRecord(e) || !nonEmpty(e.question) || !isRecord(e.options)) continue
    if (e.explanation !== null && !nonEmpty(e.explanation)) continue
    const options: Record<string, string> = {}
    for (const [oid, text] of Object.entries(e.options)) if (nonEmpty(text)) options[oid] = text
    questions[id] = { question: e.question, options, explanation: e.explanation }
  }
  return { certificationId: expectedCertId, language: 'es-419', questions }
}

function entryCovers(q: Question, e: LocaleEntry | undefined): e is LocaleEntry {
  if (!e) return false
  if ((q.explanation === null) !== (e.explanation === null)) return false
  return q.options.every((o) => nonEmpty(e.options[o.id]))
}

/** A catalog is complete only when it covers every question, option and explanation of the bank. */
export function isCatalogComplete(catalog: LocaleCatalog | null, bank: LoadedBank): boolean {
  if (!catalog || bank.questions.length === 0) return false
  return bank.questions.every((q) => entryCovers(q, catalog.questions[q.questionId]))
}

/** Same ids, option ids, correct answers and order; only text changes. */
export function localizeQuestion(q: Question, catalog: LocaleCatalog): Question {
  const e = catalog.questions[q.questionId]
  if (!entryCovers(q, e)) return q
  return {
    ...q,
    question: e.question,
    options: q.options.map((o) => ({ id: o.id, text: e.options[o.id] })),
    explanation: e.explanation,
  }
}

export function localizeBank(bank: LoadedBank, catalog: LocaleCatalog): LoadedBank {
  return { ...bank, questions: bank.questions.map((q) => localizeQuestion(q, catalog)) }
}

export async function loadCatalog(
  bankId: string,
  fetchFn: FetchLike = (u) => fetch(u),
): Promise<LocaleCatalog | null> {
  try {
    const res = await fetchFn(`${import.meta.env.BASE_URL}data/i18n/es-419/${bankId}.json`)
    if (!res.ok) return null
    return parseCatalog(await res.json(), bankId)
  } catch {
    return null
  }
}
