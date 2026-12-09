import type { CertificationConfig } from './types'

// Verified against the AWS exam guide on 2026-12-04; see docs/exam-parameters.md.
// Duration was not found on an official page, so it stays null.
// Sprint 02: the authorized bank reaches 520 reviewed questions, so it is fully available.
export const saaC03: CertificationConfig = {
  id: 'saa-c03',
  code: 'SAA-C03',
  name: 'AWS Certified Solutions Architect - Associate',
  vendor: 'AWS',
  level: 'Asociado',
  body: 'Amazon Web Services',
  accent: 'aws',
  domains: [
    { id: 'D1', name: 'Diseñar arquitecturas seguras', weightPercent: 30 },
    { id: 'D2', name: 'Diseñar arquitecturas resilientes', weightPercent: 26 },
    { id: 'D3', name: 'Diseñar arquitecturas de alto rendimiento', weightPercent: 24 },
    { id: 'D4', name: 'Diseñar arquitecturas optimizadas en costos', weightPercent: 20 },
  ],
  exam: { questionCount: 65, durationMinutes: null, passingScore: 720 },
  availability: 'en-preparacion',
  // The runtime bank comes from catalog-counts.json (lib/activeBank.ts).
  bankId: null,
}
