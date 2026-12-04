export interface DomainConfig {
  id: string
  name: string
  /** Official exam weight in percent. */
  weightPercent: number
}

export type Availability = 'disponible' | 'muestra-limitada' | 'en-preparacion'

export interface ExamConfig {
  questionCount: number
  durationMinutes: number
}

export interface CertificationConfig {
  id: string
  code: string
  name: string
  vendor: 'AWS' | 'PMI'
  level: string
  body: string
  accent: 'aws' | 'pmp'
  domains: DomainConfig[]
  /** null when the official values are not verified (simulator is deferred). */
  exam: ExamConfig | null
  availability: Availability
  /** File under /data without extension; null when no authorized bank exists. */
  bankId: string | null
}
