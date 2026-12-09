import type { CertificationConfig } from './types'

// Verified against the AWS exam guide and certification page on 2026-12-04; see docs/exam-parameters.md.
export const aifC01: CertificationConfig = {
  id: 'aif-c01',
  code: 'AIF-C01',
  name: 'AWS Certified AI Practitioner',
  vendor: 'AWS',
  level: 'Fundamental',
  body: 'Amazon Web Services',
  accent: 'aws',
  domains: [
    { id: 'D1', name: 'Fundamentos de IA y ML', weightPercent: 20 },
    { id: 'D2', name: 'Fundamentos de IA generativa', weightPercent: 24 },
    { id: 'D3', name: 'Aplicaciones de modelos fundacionales', weightPercent: 28 },
    { id: 'D4', name: 'Directrices para IA responsable', weightPercent: 14 },
    { id: 'D5', name: 'Seguridad, cumplimiento y gobernanza', weightPercent: 14 },
  ],
  exam: { questionCount: 65, durationMinutes: 90, passingScore: 700 },
  availability: 'en-preparacion',
  // The runtime bank comes from catalog-counts.json (lib/activeBank.ts).
  bankId: null,
}
