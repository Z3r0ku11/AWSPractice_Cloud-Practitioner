/**
 * Questions shown on the home page. They are copied from the published banks so that visitors do not download a whole
 * bank to see one question; sampleQuestions.test.ts fails if a copy stops matching its bank.
 */
export interface SampleQuestion {
  questionId: string
  bankId: string
  certId: string
  label: string
  question: string
  options: readonly { id: string; text: string }[]
  correct: string
  why: string
}

export const sampleQuestions: readonly SampleQuestion[] = [
  {
    questionId: 'pmp-2026-ai-original-es-be-01',
    bankId: 'pmp-2026-es-1.0.0',
    certId: 'pmp-2026',
    label: 'PMP',
    question:
      'El equipo identifica una oportunidad con alta probabilidad de materializarse y decide asegurarse de que ocurra. ¿Qué estrategia de respuesta aplica?',
    options: [
      { id: 'A', text: 'Evitar' },
      { id: 'B', text: 'Aceptar' },
      { id: 'C', text: 'Explotar' },
      { id: 'D', text: 'Transferir' },
    ],
    correct: 'C',
    why: 'Explotar es la estrategia positiva para asegurar que una oportunidad se materialice.',
  },
  {
    questionId: 'clf-c02-ai-original-es-d4-04',
    bankId: 'clf-c02-es-1.0.0',
    certId: 'clf-c02',
    label: 'AWS',
    question:
      'Una empresa quiere recibir una alerta cuando su gasto mensual en AWS supere un umbral definido. ¿Qué servicio debe configurar?',
    options: [
      { id: 'A', text: 'AWS CloudTrail' },
      { id: 'B', text: 'AWS Budgets' },
      { id: 'C', text: 'Amazon Route 53' },
      { id: 'D', text: 'AWS WAF' },
    ],
    correct: 'B',
    why: 'AWS Budgets permite definir presupuestos de costo y uso y recibir alertas al superarlos.',
  },
]
