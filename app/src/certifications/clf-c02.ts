import type { CertificationConfig } from './types'

// Verified against the AWS exam guide on 2026-12-04; see docs/exam-parameters.md.
// Duration was not found on an official page, so it stays null.
export const clfC02: CertificationConfig = {
  id: 'clf-c02',
  code: 'CLF-C02',
  name: 'AWS Certified Cloud Practitioner',
  vendor: 'AWS',
  level: 'Fundamental',
  body: 'Amazon Web Services',
  accent: 'aws',
  domains: [
    { id: 'D1', name: 'Conceptos de la nube', weightPercent: 24 },
    { id: 'D2', name: 'Seguridad y cumplimiento', weightPercent: 30 },
    { id: 'D3', name: 'Tecnología y servicios en la nube', weightPercent: 34 },
    { id: 'D4', name: 'Facturación, precios y soporte', weightPercent: 12 },
  ],
  exam: { questionCount: 65, durationMinutes: null, passingScore: 700 },
  availability: 'en-preparacion',
  // The runtime bank comes from catalog-counts.json (lib/activeBank.ts).
  bankId: null,
}
