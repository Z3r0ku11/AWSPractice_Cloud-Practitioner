import type { Question } from '../../types/question'

/** A multiple-answer question is correct only when the selected set equals the correct set. */
export function isAnswerCorrect(question: Pick<Question, 'correctAnswers'>, selected: readonly string[]): boolean {
  const chosen = new Set(selected)
  const correct = new Set(question.correctAnswers)
  if (chosen.size !== correct.size) return false
  for (const id of correct) if (!chosen.has(id)) return false
  return true
}

export interface ScoreResult {
  total: number
  answered: number
  correct: number
  incorrect: number
  unanswered: number
  /**
   * Percent of correct answers over all questions of the session (0 to 100).
   * null when the session has no questions. Not an official score.
   */
  percent: number | null
}

export function scoreAnswers(
  questions: readonly Question[],
  answers: Readonly<Record<string, readonly string[]>>,
): ScoreResult {
  let answered = 0
  let correct = 0
  for (const q of questions) {
    const selected = answers[q.questionId]
    if (!selected || selected.length === 0) continue
    answered += 1
    if (isAnswerCorrect(q, selected)) correct += 1
  }
  const total = questions.length
  return {
    total,
    answered,
    correct,
    incorrect: answered - correct,
    unanswered: total - answered,
    percent: total === 0 ? null : (correct / total) * 100,
  }
}

export interface DomainScore {
  domainId: string | null
  total: number
  answered: number
  correct: number
  percent: number | null
}

/** Per-domain score of one session. Domain null groups questions without a domain. */
export function scoreByDomain(
  questions: readonly Question[],
  answers: Readonly<Record<string, readonly string[]>>,
): DomainScore[] {
  const groups = new Map<string | null, Question[]>()
  for (const q of questions) {
    const list = groups.get(q.domainId) ?? []
    list.push(q)
    groups.set(q.domainId, list)
  }
  return [...groups.entries()].map(([domainId, qs]) => {
    const s = scoreAnswers(qs, answers)
    return { domainId, total: s.total, answered: s.answered, correct: s.correct, percent: s.percent }
  })
}
