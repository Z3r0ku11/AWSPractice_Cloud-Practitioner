import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { certifications } from '../certifications'
import { outlines } from '../courses/outlines'
import type { Question } from '../types/question'
import { DEMO_SIZE, demoFor } from './demoQuestions'

interface Lifecycle {
  banks: { certificationId: string; lifecycle: string; path: string }[]
}
const lifecycle = JSON.parse(readFileSync('../question-bank/governance/lifecycle.json', 'utf8')) as Lifecycle

test.each([...certifications.map((c) => c.id), ...outlines.map((o) => o.courseId)])('%s has a complete demo', (id) => {
  const demo = demoFor(id)
  expect(demo).toHaveLength(DEMO_SIZE)
  for (const q of demo) {
    expect(q.options.map((o) => o.id)).toContain(q.correct)
    expect(new Set(q.options.map((o) => o.text)).size).toBe(q.options.length)
    expect(q.why).not.toBe('')
  }
})

test.each(certifications.map((c) => c.id))('the demo of %s matches its active bank', (certId) => {
  const entry = lifecycle.banks.find((b) => b.certificationId === certId && b.lifecycle === 'ACTIVE')!
  const bank = JSON.parse(readFileSync(`../${entry.path}`, 'utf8')) as { questions: Question[] }
  for (const q of demoFor(certId)) {
    const original = bank.questions.find((b) => b.questionId === q.questionId)
    expect(original).toMatchObject({ question: q.question, options: q.options, correctAnswers: [q.correct] })
    expect(original?.explanation).toContain(q.why)
  }
})
