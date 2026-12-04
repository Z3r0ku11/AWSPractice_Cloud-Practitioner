import type { CertificationConfig } from './types'

// Valores de la guía oficial, verificar antes de publicar.
// Domain names and weights come from the cloudcertprep source data (MIT);
// exam duration and question count come from the public exam guide and are unverified.
// The upstream bank is a 20-question sample, so availability is limited.
export const saaC03: CertificationConfig = {
  id: 'saa-c03',
  code: 'SAA-C03',
  name: 'AWS Certified Solutions Architect - Associate',
  vendor: 'AWS',
  level: 'Asociado',
  body: 'Amazon Web Services',
  accent: 'aws',
  domains: [
    { id: 'D1', name: 'Design Secure Architectures', weightPercent: 30 },
    { id: 'D2', name: 'Design Resilient Architectures', weightPercent: 26 },
    { id: 'D3', name: 'Design High-Performing Architectures', weightPercent: 24 },
    { id: 'D4', name: 'Design Cost-Optimized Architectures', weightPercent: 20 },
  ],
  exam: { questionCount: 65, durationMinutes: 130 },
  availability: 'muestra-limitada',
  bankId: 'saa-c03',
}
