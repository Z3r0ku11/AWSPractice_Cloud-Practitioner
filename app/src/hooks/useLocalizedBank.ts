import { useCallback, useMemo } from 'react'
import type { CertificationConfig } from '../certifications'
import { domainName as baseDomainName } from '../lib/catalog'
import { useBank, type Retryable } from './useData'
import type { Language } from '../services/localeService'
import type { LoadedBank } from '../services/bankService'
import type { Question } from '../types/question'

export interface LocaleState {
  preference: Language
  /** Language actually shown. Spanish-first: always the bank's own language ("original"). */
  effective: Language
  /** Always false: the es-419 overlay is disabled (services/localeService.ts is kept but unused). */
  available: boolean
  /** Presentation only; identity function while the overlay is disabled. */
  view: (q: Question) => Question
  domainName: (cert: CertificationConfig, domainId: string | null) => string
}

const STATIC_LOCALE_BASE = { preference: 'original', effective: 'original', available: false } as const
const identity = (q: Question) => q

/**
 * Thin wrapper over useBank (Spanish-first). Catalogs of the es-419 overlay are not loaded and the stored
 * language preference is ignored; content is shown in the language of the bank.
 */
export function useLocalizedBank(
  bankId: string | null,
  version: string | null = null,
  certId?: string,
): Retryable<LoadedBank> & { locale: LocaleState } {
  const bank = useBank(bankId, version, certId)
  const domainName = useCallback(
    (cert: CertificationConfig, domainId: string | null) => baseDomainName(cert, domainId),
    [],
  )
  const locale = useMemo<LocaleState>(
    () => ({ ...STATIC_LOCALE_BASE, view: identity, domainName }),
    [domainName],
  )
  return { ...bank, locale }
}
