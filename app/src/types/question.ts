// Mirrors question-bank/schema/question.schema.json (the consolidated bank record).

export type QuestionType = 'single' | 'multiple'
export type StructuralStatus = 'valid' | 'invalid' | 'pending'
export type TechnicalStatus = 'verified' | 'ai-reviewed' | 'unverified' | 'contradiction' | 'invalid'
export type PublicationStatus = 'authorized' | 'quarantined' | 'pending'

export interface QuestionOption {
  id: string
  text: string
}

export interface SourceReference {
  source: string
  originalId: string | null
  file?: string | null
  location?: string | null
  sourceCommit?: string
  license?: string
  holder?: string
}

export interface QuestionLicense {
  spdx: string
  holder: string
  notes?: string | null
}

export interface Question {
  questionId: string
  certificationId: string
  domainId: string | null
  taskId: string | null
  enablerIds: string[]
  question: string
  options: QuestionOption[]
  correctAnswers: string[]
  questionType: QuestionType
  explanation: string | null
  difficulty: 'easy' | 'medium' | 'hard' | null
  developmentApproach: 'predictive' | 'adaptive' | 'hybrid' | null
  services: string[]
  sourceReferences: SourceReference[]
  license: QuestionLicense
  sourceCommit: string
  sourceLastVerified: string | null
  validationStatus: { structural: StructuralStatus; technical: TechnicalStatus }
  publicationStatus: PublicationStatus
  language: string
  contentVersion: string
}

export type BankLifecycle = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED' | 'QUARANTINE'
/** Envelope of a question bank, as the API sends it. Only ACTIVE banks are served. */
export interface BankFile {
  certificationId: string
  contentVersion: string
  bankId?: string
  language?: string
  bankVersion?: string
  lifecycle?: BankLifecycle
  count: number
  questions: Question[]
}
/** One bank listed in catalog-counts.json (active banks only). */
export interface CatalogBank {
  bankId: string
  language: string
  version: string
  lifecycle: BankLifecycle
  total: number
}
/** app/public/data/catalog-counts.json */
export interface CatalogCounts {
  certifications: Record<
    string,
    {
      total: number
      byDomain: Record<string, number>
      byType: Record<string, number>
      banks: CatalogBank[]
    }
  >
}
