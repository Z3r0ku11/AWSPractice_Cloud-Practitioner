import type { BankFile, CatalogCounts, Question } from '../types/question'

export interface LoadedBank {
  certificationId: string
  contentVersion: string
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

export async function loadBank(
  certId: string,
  fetchFn: FetchLike = (u) => fetch(u),
): Promise<LoadedBank> {
  return parseBank(await getJson(certId, fetchFn), certId)
}

export async function loadCatalogCounts(fetchFn: FetchLike = (u) => fetch(u)): Promise<CatalogCounts> {
  const raw = await getJson('catalog-counts', fetchFn)
  if (!isRecord(raw) || !isRecord(raw.certifications)) {
    throw new Error('Formato de conteos inválido')
  }
  return raw as unknown as CatalogCounts
}

export type { BankFile }
