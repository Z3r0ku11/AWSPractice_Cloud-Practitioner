import type { Question } from '../types/question'

export function makeQuestion(id: string, over: Partial<Question> = {}): Question {
  return {
    questionId: id,
    certificationId: 'clf-c02',
    domainId: 'D1',
    taskId: null,
    enablerIds: [],
    question: `Question ${id}`,
    options: [
      { id: 'A', text: 'Option A' },
      { id: 'B', text: 'Option B' },
      { id: 'C', text: 'Option C' },
      { id: 'D', text: 'Option D' },
    ],
    correctAnswers: ['B'],
    questionType: 'single',
    explanation: null,
    difficulty: null,
    developmentApproach: null,
    services: [],
    sourceReferences: [{ source: 'test', originalId: id }],
    license: { spdx: 'MIT', holder: 'Test' },
    sourceCommit: 'abc1234',
    sourceLastVerified: null,
    validationStatus: { structural: 'valid', technical: 'unverified' },
    publicationStatus: 'authorized',
    language: 'en',
    contentVersion: '1.0.0',
    ...over,
  }
}

export function makeMulti(id: string, over: Partial<Question> = {}): Question {
  return makeQuestion(id, { questionType: 'multiple', correctAnswers: ['A', 'C'], ...over })
}

export function makeBank(n: number, domains: (string | null)[] = ['D1', 'D2']): Question[] {
  return Array.from({ length: n }, (_, i) =>
    makeQuestion(`q${i + 1}`, { domainId: domains[i % domains.length] }),
  )
}
