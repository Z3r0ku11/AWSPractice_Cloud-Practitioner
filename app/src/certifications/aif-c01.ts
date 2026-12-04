import type { CertificationConfig } from './types'

// Valores de la guía oficial, verificar antes de publicar.
// Domain names and weights come from the cloudcertprep source data (MIT);
// exam duration and question count come from the public exam guide and are unverified.
export const aifC01: CertificationConfig = {
  id: 'aif-c01',
  code: 'AIF-C01',
  name: 'AWS Certified AI Practitioner',
  vendor: 'AWS',
  level: 'Fundamental',
  body: 'Amazon Web Services',
  accent: 'aws',
  domains: [
    { id: 'D1', name: 'Fundamentals of AI and ML', weightPercent: 20 },
    { id: 'D2', name: 'Fundamentals of Generative AI', weightPercent: 24 },
    { id: 'D3', name: 'Applications of Foundation Models', weightPercent: 28 },
    { id: 'D4', name: 'Guidelines for Responsible AI', weightPercent: 14 },
    { id: 'D5', name: 'Security, Compliance, and Governance', weightPercent: 14 },
  ],
  exam: { questionCount: 65, durationMinutes: 90 },
  availability: 'disponible',
  bankId: 'aif-c01',
}
