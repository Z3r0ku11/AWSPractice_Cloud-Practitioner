import { useCallback, useMemo } from 'react'
import type { CertificationConfig } from '../certifications'
import { domainName as baseDomainName } from '../lib/catalog'
import { useBank, type Retryable } from './useData'
import { usePromise } from './usePromise'
import {
  ES419_DOMAIN_NAMES,
  isCatalogComplete,
  loadCatalog,
  localizeQuestion,
  type Language,
  type LocaleCatalog,
} from '../services/localeService'
import type { LoadedBank } from '../services/bankService'
import type { Question } from '../types/question'
import { useLanguagePreference } from '../state/language'

const catalogs = new Map<string, Promise<LocaleCatalog | null>>()
function getCatalog(bankId: string): Promise<LocaleCatalog | null> {
  let p = catalogs.get(bankId)
  if (!p) {
    p = loadCatalog(bankId)
    catalogs.set(bankId, p)
  }
  return p
}
/** Test helper: forget cached catalogs. */
export function clearCatalogCache(): void {
  catalogs.clear()
}

export interface LocaleState {
  preference: Language
  /** Language actually shown. Falls back to "original" until the catalog of this certification is complete. */
  effective: Language
  /** true when es-419 can be selected for this certification. */
  available: boolean
  /** Presentation only: swaps the text of a question. Selection, timer, scoring and saving use the original bank. */
  view: (q: Question) => Question
  domainName: (cert: CertificationConfig, domainId: string | null) => string
}

/**
 * useBank plus a presentation layer. `data` is always the original bank object (same identity whatever the
 * language), so changing language never rebuilds sessions. Render text through locale.view().
 */
export function useLocalizedBank(bankId: string | null): Retryable<LoadedBank> & { locale: LocaleState } {
  const bank = useBank(bankId)
  const catalog = usePromise(bankId ? getCatalog(bankId) : null)
  const preference = useLanguagePreference()
  const loaded = bank.status === 'ready' ? bank.data : null
  const cat = catalog.status === 'ready' ? catalog.data : null
  const available = !!loaded && isCatalogComplete(cat, loaded)
  const effective: Language = preference === 'es-419' && available ? 'es-419' : 'original'
  const view = useCallback(
    (q: Question) => (cat && effective === 'es-419' ? localizeQuestion(q, cat) : q),
    [cat, effective],
  )
  const domainName = useCallback(
    (cert: CertificationConfig, domainId: string | null) =>
      (effective === 'es-419' && domainId !== null ? ES419_DOMAIN_NAMES[cert.id]?.[domainId] : undefined) ??
      baseDomainName(cert, domainId),
    [effective],
  )
  const locale = useMemo<LocaleState>(
    () => ({ preference, effective, available, view, domainName }),
    [preference, effective, available, view, domainName],
  )
  return { ...bank, locale }
}
