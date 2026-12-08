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
    { id: 'D1', name: 'Fundamentals of AI and ML', weightPercent: 20 },
    { id: 'D2', name: 'Fundamentals of Generative AI', weightPercent: 24 },
    { id: 'D3', name: 'Applications of Foundation Models', weightPercent: 28 },
    { id: 'D4', name: 'Guidelines for Responsible AI', weightPercent: 14 },
    { id: 'D5', name: 'Security, Compliance, and Governance', weightPercent: 14 },
  ],
  exam: { questionCount: 65, durationMinutes: 90, passingScore: 700 },
  availability: 'en-preparacion',
  // Sprint 03 Spanish-first: no active bank yet. The runtime bank comes from catalog-counts.json (lib/activeBank.ts).
  bankId: null,
}
