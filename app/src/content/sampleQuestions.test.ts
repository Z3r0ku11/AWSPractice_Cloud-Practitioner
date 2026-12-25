import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import type { Question } from '../types/question'
import { sampleQuestions } from './sampleQuestions'

test.each(sampleQuestions)('$questionId matches its published bank', (sample) => {
  const bank = JSON.parse(readFileSync(`public/data/${sample.bankId}.json`, 'utf8')) as { questions: Question[] }
  const original = bank.questions.find((q) => q.questionId === sample.questionId)
  expect(original).toMatchObject({
    certificationId: sample.certId,
    question: sample.question,
    options: sample.options,
    correctAnswers: [sample.correct],
  })
  expect(original?.explanation).toContain(sample.why)
})
