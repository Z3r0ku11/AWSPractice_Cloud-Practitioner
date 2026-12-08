import { vi } from 'vitest'
import { getCertification } from '../certifications'
import type { Question } from '../types/question'
import { makeQuestion } from './fixtures'

/** Test-only helpers: serve in-memory ACTIVE banks through a stubbed fetch. No bank file is committed under public/data. */
export const TEST_BANK_VERSION = '1.0.0'
export const CERT_IDS = ['clf-c02', 'aif-c01', 'saa-c03', 'pmp-2026'] as const

export const bankIdOf = (certId: string) => `${certId}-es`
/** LocalStorage scope of the test bank of a certification. */
export const scopeOf = (certId: string) => `${bankIdOf(certId)}@${TEST_BANK_VERSION}`

export interface BankStubOptions {
  /** Certifications whose bank file answers with this HTTP status instead of the bank. */
  failBank?: Record<string, number>
  /** Status of catalog-counts.json (default 200). */
  countsStatus?: number
  /** Extra catalog entries (for example an INACTIVE legacy bank) merged into the counts of a certification. */
  extraBanks?: Record<string, unknown[]>
}

export function countsFor(banks: Record<string, Question[]>, extraBanks: Record<string, unknown[]> = {}) {
  const certifications: Record<string, unknown> = {}
  for (const id of CERT_IDS) {
    const qs = banks[id] ?? []
    const active =
      qs.length > 0
        ? [{ bankId: bankIdOf(id), language: 'es', version: TEST_BANK_VERSION, lifecycle: 'ACTIVE', total: qs.length }]
        : []
    const byDomain: Record<string, number> = {}
    for (const q of qs) byDomain[q.domainId ?? 'null'] = (byDomain[q.domainId ?? 'null'] ?? 0) + 1
    certifications[id] = {
      total: qs.length,
      byDomain,
      byType: {},
      banks: [...active, ...(extraBanks[id] ?? [])],
    }
  }
  return { certifications }
}

/**
 * Stubs global fetch: catalog-counts.json lists an ACTIVE bank for every certification given in `banks`;
 * data/<certId>-es.json serves that bank. Certifications not given have no active bank.
 */
export function stubBanks(banks: Record<string, Question[]>, opts: BankStubOptions = {}) {
  const fetchMock = vi.fn(async (url: string) => {
    if (url.endsWith('catalog-counts.json')) {
      const status = opts.countsStatus ?? 200
      return { ok: status === 200, status, json: async () => countsFor(banks, opts.extraBanks) }
    }
    for (const [certId, questions] of Object.entries(banks)) {
      if (url.endsWith(`/${bankIdOf(certId)}.json`)) {
        const status = opts.failBank?.[certId]
        if (status) return { ok: false, status, json: async () => ({}) }
        return {
          ok: true,
          status: 200,
          json: async () => ({
            certificationId: certId,
            contentVersion: TEST_BANK_VERSION,
            bankId: bankIdOf(certId),
            bankVersion: TEST_BANK_VERSION,
            language: 'es',
            lifecycle: 'ACTIVE',
            count: questions.length,
            questions,
          }),
        }
      }
    }
    return { ok: false, status: 404, json: async () => ({}) }
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

/** Synthetic PMP test bank (test-only, never published): `perTask` questions per ECO task, approaches rotating. */
export function makePmpBank(perTask = 12): Question[] {
  const approaches = ['predictive', 'adaptive', 'hybrid'] as const
  return getCertification('pmp-2026')!.ecoTasks!.flatMap((t) =>
    Array.from({ length: perTask }, (_, i) =>
      makeQuestion(`${t.id}-${i}`, {
        certificationId: 'pmp-2026',
        domainId: t.domainId,
        taskId: t.id,
        developmentApproach: approaches[i % approaches.length],
      }),
    ),
  )
}