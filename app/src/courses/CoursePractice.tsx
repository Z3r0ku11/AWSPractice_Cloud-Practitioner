import { useEffect, useRef, useState } from 'react'
import quiz from '../pages/Quiz.module.css'
import { ReviewItem } from './AssessmentPage'
import { readAnswers, saveAnswers, type SavedAnswers } from './practiceAnswers'
import Markdown from './Markdown'
import type { AttemptQuestion } from './types'

interface Props {
  courseId: string
  blockId: string
  questions: readonly AttemptQuestion[]
}

const rightIds = (q: AttemptQuestion) => q.choices.filter((c) => c.correct).map((c) => c.id)
const isRight = (q: AttemptQuestion, picked: readonly string[]) => {
  const right = rightIds(q)
  return right.length === picked.length && right.every((id) => picked.includes(id))
}

/** Practice with questions of the course itself, for courses without a bank in this site. The answer shows at once. */
export default function CoursePractice({ courseId, blockId, questions }: Props) {
  const [answers, setAnswers] = useState<SavedAnswers>(() => readAnswers(courseId, blockId))
  const pendingAt = questions.findIndex((q) => !answers[q.questionId])
  const [index, setIndex] = useState(pendingAt)
  const [picked, setPicked] = useState<string[]>([])
  const [moved, setMoved] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)

  const keep = (next: SavedAnswers) => {
    setAnswers(next)
    saveAnswers(courseId, blockId, next)
  }
  const go = (to: number) => {
    setIndex(to)
    setPicked([])
    setMoved(true)
  }
  useEffect(() => {
    if (moved) heading.current?.focus()
  }, [moved, index])

  if (questions.length === 0) {
    return (
      <p role="alert" className="notice notice-bad">
        No se pudieron cargar las preguntas de esta sesión.
      </p>
    )
  }

  const question = questions[index]
  if (!question) {
    const missed = questions.filter((q) => !isRight(q, answers[q.questionId] ?? []))
    return (
      <section className="stack" aria-labelledby="resultado">
        <h2 id="resultado" ref={heading} tabIndex={-1}>
          Acertaste {questions.length - missed.length} de {questions.length}
        </h2>
        {missed.length > 0 && (
          <>
            <p>Revisa las que fallaste:</p>
            <ol className={quiz.review}>
              {missed.map((q) => (
                <ReviewItem key={q.questionId} question={{ ...q, answer: { choiceIds: answers[q.questionId] ?? [], flagged: false } }} />
              ))}
            </ol>
          </>
        )}
        <div>
          <button
            type="button"
            className="btn"
            onClick={() => {
              keep({})
              go(0)
            }}
          >
            Repetir la práctica
          </button>
        </div>
      </section>
    )
  }

  const given = answers[question.questionId]
  const selected = given ?? picked
  const multiple = question.type === 'multiple'
  const answer = (ids: string[]) => keep({ ...answers, [question.questionId]: ids })
  const pick = (id: string) => {
    if (!multiple) answer([id])
    else setPicked(picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id])
  }

  return (
    <section className="stack" aria-label="Práctica">
      <h2 ref={heading} tabIndex={-1}>
        Pregunta {index + 1} de {questions.length}
      </h2>
      <div className="card stack">
        <div id="enunciado">
          <Markdown text={question.stem} />
        </div>
        {multiple && <p className="muted">Marca todas las respuestas correctas.</p>}
        <ul className={quiz.options} role="group" aria-labelledby="enunciado">
          {question.choices.map((c) => {
            const mine = selected.includes(c.id)
            const mark = given && (c.correct ? quiz.right : mine ? quiz.wrong : '')
            return (
              <li key={c.id} role="presentation">
                <label className={`${quiz.option} ${mine ? quiz.selected : ''} ${mark ?? ''}`}>
                  <input
                    type={multiple ? 'checkbox' : 'radio'}
                    name={question.questionId}
                    checked={mine}
                    disabled={!!given}
                    onChange={() => pick(c.id)}
                  />
                  <span>{c.text}</span>
                  {given && c.correct && <strong className={quiz.tag}>Correcta</strong>}
                  {given && mine && !c.correct && <strong className={quiz.tag}>Tu respuesta (incorrecta)</strong>}
                </label>
              </li>
            )
          })}
        </ul>
        {multiple && !given && (
          <div>
            <button type="button" className="btn btn-primary" disabled={picked.length === 0} onClick={() => answer(picked)}>
              Comprobar respuesta
            </button>
          </div>
        )}
        <div role="status">
          {given && (
            <div className={`notice ${isRight(question, given) ? 'notice-ok' : 'notice-bad'}`}>
              <p>
                <strong>{isRight(question, given) ? 'Correcto' : 'Incorrecto'}</strong>
              </p>
              {question.explanation && <p>{question.explanation}</p>}
            </div>
          )}
        </div>
      </div>
      {given && (
        <div>
          <button type="button" className="btn btn-primary" onClick={() => go(pendingAt)}>
            {pendingAt < 0 ? 'Ver resultado' : 'Siguiente pregunta'}
          </button>
        </div>
      )}
    </section>
  )
}
