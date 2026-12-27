import type { CertificationConfig, ExamConfig } from '../certifications'
import type { CatalogBank, CatalogCounts } from '../types/question'

/** The one ACTIVE bank a certification currently uses. */
export interface ActiveBank {
  bankId: string
  language: string
  version: string
  total: number
}

/**
 * A certification config completed at runtime from catalog-counts.json. `bankId` is null and
 * `availability` is `en-preparacion` until an ACTIVE bank with questions exists.
 */
export interface ResolvedCert extends CertificationConfig {
  activeBank: ActiveBank | null
  /** Active questions (sum of ACTIVE banks only). 0 when there is no active bank. */
  activeTotal: number
  bankVersion: string | null
  /** LocalStorage scope of the active bank (`<bankId>@<version>`); null without an active bank. */
  scope: string | null
}

export const bankScope = (bank: Pick<ActiveBank, 'bankId' | 'version'>): string => `${bank.bankId}@${bank.version}`

/**
 * Picks the ACTIVE bank of a certification: Spanish first, then the largest. INACTIVE, ARCHIVED and
 * QUARANTINE banks are never considered and never counted.
 */
export function pickActiveBank(banks: readonly CatalogBank[]): ActiveBank | null {
  const active = banks.filter((b) => b.lifecycle === 'ACTIVE' && b.total > 0)
  const ranked = [...active].sort(
    (a, b) => Number(b.language === 'es') - Number(a.language === 'es') || b.total - a.total,
  )
  const best = ranked[0]
  return best ? { bankId: best.bankId, language: best.language, version: best.version, total: best.total } : null
}

export function resolveCert(cert: CertificationConfig, counts: CatalogCounts | null): ResolvedCert {
  const banks = counts?.certifications[cert.id]?.banks ?? []
  const activeBank = pickActiveBank(banks)
  const activeTotal = banks.filter((b) => b.lifecycle === 'ACTIVE').reduce((n, b) => n + b.total, 0)
  return {
    ...cert,
    bankId: activeBank?.bankId ?? null,
    availability: activeBank ? 'disponible' : 'en-preparacion',
    activeBank,
    activeTotal,
    bankVersion: activeBank?.version ?? null,
    scope: activeBank ? bankScope(activeBank) : null,
  }
}

export const resolveCerts = (certs: readonly CertificationConfig[], counts: CatalogCounts | null): ResolvedCert[] =>
  certs.map((c) => resolveCert(c, counts))

/**
 * true when the active content cannot start the activity: no active questions (0 or unknown), or fewer than the
 * exam size when `requireFullExam` is set. The count is always the ACTIVE count; inactive banks are never added.
 */
export function isInsufficient(
  count: number | null,
  exam: ExamConfig | null = null,
  opts: { requireFullExam?: boolean } = {},
): boolean {
  if (count === null || count <= 0) return true
  if (opts.requireFullExam && exam?.questionCount != null) return count < exam.questionCount
  return false
}
