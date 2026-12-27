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

/** One ECO task of a certification that publishes a task/enabler outline (PMP). */
export interface EcoTask {
  id: string
  domainId: string
  /** Task number inside its domain, in ECO order. */
  number: number
  /** Own-wording Spanish title (not ECO text). */
  title: string
  /** Verified enabler count. Enabler ids are `<id>-eNN`. */
  enablerCount: number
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
  /** Static default: null. The ACTIVE bank (file under /data without extension) is resolved at runtime from catalog-counts.json. */
  bankId: string | null
  /** Task/enabler outline; only certifications with an ECO (PMP) define it. */
  ecoTasks?: readonly EcoTask[]
}
