import type { CertificationConfig } from './types'

// Verified against the AWS exam guide on 2026-12-04; see docs/exam-parameters.md.
// Duration was not found on an official page, so it stays null.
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
  exam: { questionCount: 65, durationMinutes: null, passingScore: 720 },
  availability: 'muestra-limitada',
  bankId: 'saa-c03',
}
