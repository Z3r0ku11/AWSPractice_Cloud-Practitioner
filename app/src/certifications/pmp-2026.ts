import type { CertificationConfig } from './types'

// Weights and domain ids follow question-bank/pmi/pmp-2026/eco-skeleton.json, which takes them
// from the product brief. They are not verified against the ECO (not available locally).
// No authorized PMP bank exists in Sprint 01 and exam timing is not verified.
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
  exam: null,
  availability: 'en-preparacion',
  bankId: null,
}
