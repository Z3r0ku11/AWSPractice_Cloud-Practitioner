import { useSearchParams } from 'react-router-dom'
import { certifications, type CertificationConfig } from '../certifications'

/**
 * Certification chosen with the `cert` search parameter, among those that have an authorized bank (or
 * those accepted by `filter`). Returns undefined when none qualifies.
 */
export function useCertParam(filter: (c: CertificationConfig) => boolean = (c) => c.bankId !== null) {
  const [params, setParams] = useSearchParams()
  const list = certifications.filter(filter)
  const requested = params.get('cert')
  const cert = list.find((c) => c.id === requested) ?? list[0]
  return { cert, list, setCert: (id: string) => setParams({ cert: id }) }
}
