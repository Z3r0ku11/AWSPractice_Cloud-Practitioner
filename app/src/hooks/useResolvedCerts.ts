import { useMemo } from 'react'
import { certifications } from '../certifications'
import { usePracticeFilter } from '../courses/access'
import { resolveCerts, type ResolvedCert } from '../lib/activeBank'
import { useCatalogCounts } from './useData'

export type ResolvedCerts =
  | { status: 'loading'; certs: ResolvedCert[] }
  | { status: 'error'; certs: ResolvedCert[]; message: string; retry: () => void }
  | { status: 'ready'; certs: ResolvedCert[] }

/**
 * Certification configs completed with the ACTIVE bank published in catalog-counts.json. While the counts load
 * or fail, every certification is resolved as "en preparación" (no bank), never with stale or legacy data.
 * Inside the site, only the certifications the person has bought are returned.
 */
export function useResolvedCerts(): ResolvedCerts {
  const counts = useCatalogCounts()
  const data = counts.status === 'ready' ? counts.data : null
  const allowed = usePracticeFilter()
  const certs = useMemo(
    () => resolveCerts(allowed ? certifications.filter((c) => allowed.includes(c.id)) : certifications, data),
    [allowed, data],
  )
  if (counts.status === 'error') return { status: 'error', certs, message: counts.message, retry: counts.retry }
  if (counts.status === 'ready') return { status: 'ready', certs }
  return { status: 'loading', certs }
}
