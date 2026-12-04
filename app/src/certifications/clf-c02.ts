import type { CertificationConfig } from './types'

// Valores de la guía oficial, verificar antes de publicar.
// Domain names and weights come from the cloudcertprep source data (MIT);
// exam duration and question count come from the public exam guide and are unverified.
export const clfC02: CertificationConfig = {
  id: 'clf-c02',
  code: 'CLF-C02',
  name: 'AWS Certified Cloud Practitioner',
  vendor: 'AWS',
  level: 'Fundamental',
  body: 'Amazon Web Services',
  accent: 'aws',
  domains: [
    { id: 'D1', name: 'Cloud Concepts', weightPercent: 24 },
    { id: 'D2', name: 'Security & Compliance', weightPercent: 30 },
    { id: 'D3', name: 'Cloud Technology & Services', weightPercent: 34 },
    { id: 'D4', name: 'Billing, Pricing & Support', weightPercent: 12 },
  ],
  exam: { questionCount: 65, durationMinutes: 90 },
  availability: 'disponible',
  bankId: 'clf-c02',
}
