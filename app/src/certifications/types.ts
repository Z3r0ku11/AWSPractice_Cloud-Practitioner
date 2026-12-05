export interface DomainConfig {
  id: string
  name: string
  /** Official exam weight in percent. */
  weightPercent: number
}

export type Availability = 'disponible' | 'muestra-limitada' | 'en-preparacion'

/** Every field is null when it could not be verified against an official source (docs/exam-parameters.md). */
export interface ExamConfig {
  /** Total questions delivered, including unscored ones. */
  questionCount: number | null
  durationMinutes: number | null
  /** Minimum passing scaled score (AWS 100-1000). null when the vendor does not publish it. */
  passingScore: number | null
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
