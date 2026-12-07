import { pmpEcoTasks } from './pmp-2026-eco'
import type { CertificationConfig } from './types'

// Weights, question count and duration verified on pmi.org on 2026-12-04; see docs/exam-parameters.md.
// PMI does not publish a passing score, so it is null. The ECO PDF is not copied into the repo.
// Sprint 02: an authorized bank of original, reviewed questions is published (fewer than the 500 target), so availability is limited.
export const pmp2026: CertificationConfig = {
  id: 'pmp-2026',
  code: 'PMP 2026',
  name: 'Project Management Professional',
  vendor: 'PMI',
  level: 'Profesional',
  body: 'Project Management Institute',
  accent: 'pmp',
  domains: [
    { id: 'people', name: 'People', weightPercent: 33 },
    { id: 'process', name: 'Process', weightPercent: 41 },
    { id: 'business-environment', name: 'Business Environment', weightPercent: 26 },
  ],
  exam: { questionCount: 180, durationMinutes: 240, passingScore: null },
  availability: 'muestra-limitada',
  bankId: 'pmp-2026',
  ecoTasks: pmpEcoTasks,
}
