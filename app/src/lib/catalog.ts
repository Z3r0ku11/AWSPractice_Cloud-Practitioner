import type { Availability, CertificationConfig } from '../certifications'

export function availabilityLabel(cert: CertificationConfig, total: number | null): string {
  const map: Record<Availability, string> = {
    disponible: 'Disponible',
    'muestra-limitada': total === null ? 'Muestra limitada' : `Muestra limitada (${total})`,
    'en-preparacion': 'En preparación: sin banco autorizado',
  }
  return map[cert.availability]
}

export function availabilityClass(cert: CertificationConfig): string {
  return cert.availability === 'disponible' ? 'badge badge-ok' : 'badge badge-warn'
}

/** Domain label for a bank record: configured name when known, else the id, else "Sin dominio". */
export function domainName(cert: CertificationConfig, domainId: string | null): string {
  if (domainId === null) return 'Sin dominio'
  return cert.domains.find((d) => d.id === domainId)?.name ?? domainId
}
