import type { CertificationConfig } from '../certifications'

/** Domain label for a bank record: configured name when known, else the id, else "Sin dominio". */
export function domainName(cert: CertificationConfig, domainId: string | null): string {
  if (domainId === null) return 'Sin dominio'
  return cert.domains.find((d) => d.id === domainId)?.name ?? domainId
}
