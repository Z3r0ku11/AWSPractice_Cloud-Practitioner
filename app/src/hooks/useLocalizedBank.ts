import { useMemo } from 'react'
import { useBank, type Retryable } from './useData'
import { usePromise } from './usePromise'
import { loadCatalog, isCatalogComplete, localizeBank, type Language, type LocaleCatalog } from '../services/localeService'
import type { LoadedBank } from '../services/bankService'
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
}

/** useBank plus the es-419 text layer. Without a complete catalog the original bank object is returned as is. */
export function useLocalizedBank(bankId: string | null): Retryable<LoadedBank> & { locale: LocaleState } {
  const bank = useBank(bankId)
  const catalog = usePromise(bankId ? getCatalog(bankId) : null)
  const preference = useLanguagePreference()
  const loaded = bank.status === 'ready' ? bank.data : null
  const cat = catalog.status === 'ready' ? catalog.data : null
  const available = !!loaded && isCatalogComplete(cat, loaded)
  const effective: Language = preference === 'es-419' && available ? 'es-419' : 'original'
  const localized = useMemo(
    () => (loaded && cat && effective === 'es-419' ? localizeBank(loaded, cat) : loaded),
    [loaded, cat, effective],
  )
  const result = bank.status === 'ready' && localized ? { ...bank, data: localized } : bank
  return { ...result, locale: { preference, effective, available } }
}
