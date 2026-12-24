import { aifC01 } from './aif-c01'
import { clfC02 } from './clf-c02'
import { pmp2026 } from './pmp-2026'
import { saaC03 } from './saa-c03'
import type { CertificationConfig } from './types'

export type { Availability, CertificationConfig, DomainConfig, EcoTask, ExamConfig } from './types'

/** Registry. Adding a certification means adding a config file and one entry here. */
export const certifications: readonly CertificationConfig[] = [clfC02, aifC01, saaC03, pmp2026]

export function getCertification(id: string): CertificationConfig | undefined {
  return certifications.find((c) => c.id === id)
}
