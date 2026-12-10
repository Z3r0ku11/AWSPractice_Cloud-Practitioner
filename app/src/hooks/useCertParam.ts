import { useSearchParams } from 'react-router-dom'
import type { ResolvedCert } from '../lib/activeBank'
import { useResolvedCerts } from './useResolvedCerts'

/**
 * Certification chosen with the `cert` search parameter, among those that have an ACTIVE bank (or those accepted
 * by `filter`). `cert` is undefined when none qualifies (for example "Banco en preparación" for every certification).
 */
export function useCertParam(filter: (c: ResolvedCert) => boolean = (c) => c.bankId !== null) {
  const [params, setParams] = useSearchParams()
  const resolved = useResolvedCerts()
  const list = resolved.certs.filter(filter)
  const requested = params.get('cert')
  const cert = list.find((c) => c.id === requested) ?? list[0]
  return {
    status: resolved.status,
    message: resolved.status === 'error' ? resolved.message : null,
    retry: resolved.status === 'error' ? resolved.retry : undefined,
    /** All certifications (resolved), including those without an active bank. */
    all: resolved.certs,
    cert,
    list,
    setCert: (id: string) => setParams({ cert: id }),
  }
}
