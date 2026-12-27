import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { formatDuration } from '../lib/format'
import quiz from '../pages/Quiz.module.css'
import styles from './courses.module.css'
import { formatRatio } from './format'
import { request } from './http'
import Markdown from './Markdown'
import type { AttemptQuestion, AttemptView, EligibilityResponse } from './types'
import { AccountBar, CourseGate, RequireSession } from './ui'
import { useApi } from './useApi'

export function CampusEvaluacion() {
  const { courseId = '', assessmentId = '' } = useParams()
  return (
    <RequireSession title="Evaluación">
      <Assessment key={assessmentId} courseId={courseId} assessmentId={assessmentId} />
    </RequireSession>
  )
}

const messageOf = (e: unknown) => (e instanceof Error ? e.message : 'Ocurrió un error inesperado.')

function Assessment({ courseId, assessmentId }: { courseId: string; assessmentId: string }) {
  const base = `/api/assessments/${encodeURIComponent(assessmentId)}`
  const eligibility = useApi<EligibilityResponse>(`${base}/eligibility`)
  const [attempt, setAttempt] = useState<AttemptView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const back = (
    <p>
      <Link to={`/campus/${courseId}`}>Volver al curso</Link>
    </p>
  )

  if (attempt?.status === 'IN_PROGRESS') return <Runner key={attempt.attemptId} attempt={attempt} onDone={setAttempt} />
  if (attempt) {
    return (
      <div className="stack narrow">
        {back}
        <Result
          attempt={attempt}
          onAgain={() => {
            setAttempt(null)
            eligibility.retry()
          }}
        />
      </div>
    )
  }
  if (eligibility.status !== 'ready') {
    return (
      <div className="stack narrow">
        <AccountBar />
        {back}
        {eligibility.status === 'error' ? (
          <CourseGate courseId={courseId} error={eligibility.error} onRetry={eligibility.retry} />
        ) : (
          <p role="status">Cargando la evaluación…</p>
        )}
      </div>
    )
  }

  const { config, openAttemptId, canStart, reasons, attemptsUsed } = eligibility.data
  const start = async () => {
    setBusy(true)
    setError(null)
    try {
      setAttempt(await request<AttemptView>(`${base}/attempts`, { method: 'POST' }))
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="stack narrow">
      {back}
      <h1>{config.title}</h1>
      <ul>
        <li>{config.questionCount} preguntas</li>
        <li>{config.timeLimitSeconds ? `${Math.round(config.timeLimitSeconds / 60)} minutos` : 'Sin límite de tiempo'}</li>
        <li>Se aprueba con {formatRatio(config.passingScore)}</li>
        {config.maxAttempts !== null && (
          <li>
            Intentos usados: {attemptsUsed} de {config.maxAttempts}
          </li>
        )}
      </ul>
      {config.timeLimitSeconds !== null && <p>El tiempo sigue corriendo aunque cierres la página.</p>}
      {reasons.map((r) => (
        <p key={r} className="notice">
          {r}
        </p>
      ))}
      {error && (
        <p role="alert" className="notice notice-bad">
          {error}
        </p>
      )}
      <button type="button" className="btn btn-primary" disabled={busy || (!canStart && !openAttemptId)} onClick={start}>
        {openAttemptId ? 'Retomar intento' : 'Comenzar'}
      </button>
    </div>
  )
}

type Answer = { choiceIds: string[]; flagged: boolean }
const EMPTY: Answer = { choiceIds: [], flagged: false }

function Runner({ attempt, onDone }: { attempt: AttemptView; onDone: (a: AttemptView) => void }) {
  const [answers, setAnswers] = useState<Record<string, Answer>>(() =>
    Object.fromEntries(attempt.questions.map((q) => [q.questionId, q.answer ?? EMPTY])),
  )
  const [index, setIndex] = useState(() => {
    const first = attempt.questions.findIndex((q) => !q.answer?.choiceIds.length)
    return first === -1 ? 0 : first
  })
  const [confirming, setConfirming] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deadline] = useState(() =>
    attempt.remainingSeconds === null ? null : Date.now() + attempt.remainingSeconds * 1000,
  )
  const [now, setNow] = useState(() => Date.now())
  const path = `/api/attempts/${encodeURIComponent(attempt.attemptId)}`

  // Answers not yet confirmed by the server. They are sent one at a time, so an old value never overwrites a new one.
  const dirty = useRef(new Map<string, Answer>())
  const flushing = useRef<Promise<void> | null>(null)
  const flush = useCallback((): Promise<void> => {
    if (flushing.current) return flushing.current
    const run = async () => {
      while (dirty.current.size > 0) {
        const [questionId, answer] = dirty.current.entries().next().value!
        await request(`${path}/answers`, { method: 'PUT', body: { questionId, ...answer } })
        if (dirty.current.get(questionId) === answer) dirty.current.delete(questionId)
      }
    }
    flushing.current = run().finally(() => {
      flushing.current = null
    })
    return flushing.current
  }, [path])

  const save = (questionId: string, answer: Answer) => {
    setAnswers((a) => ({ ...a, [questionId]: answer }))
    dirty.current.set(questionId, answer)
    flush().then(
      () => setError(null),
      () => setError('No se pudo guardar tu última respuesta. La enviaremos de nuevo al responder o al entregar.'),
    )
  }

  const submit = useCallback(
    async (expired: boolean) => {
      setSubmitting(true)
      setError(null)
      try {
        // Once time is over the server no longer takes answers, so a refused one must not block the result.
        if (expired) await flush().catch(() => undefined)
        else await flush()
        let done: AttemptView
        try {
          done = await request<AttemptView>(`${path}/submit`, { method: 'POST' })
        } catch (e) {
          // The server may have graded the attempt already (time over, or the first response was lost).
          done = await request<AttemptView>(path).catch(() => {
            throw e
          })
          if (done.status === 'IN_PROGRESS') throw e
        }
        onDone(done)
      } catch (e) {
        setError(`No se pudo entregar: ${messageOf(e)}`)
        setSubmitting(false)
      }
    },
    [flush, path, onDone],
  )

  const expiredSent = useRef(false)
  useEffect(() => {
    if (deadline === null) return
    const timer = window.setInterval(() => {
      const t = Date.now()
      setNow(t)
      if (t >= deadline && !expiredSent.current) {
        expiredSent.current = true
        void submit(true)
      }
    }, 1000)
    return () => window.clearInterval(timer)
  }, [deadline, submit])

  const heading = useRef<HTMLHeadingElement>(null)
  const goTo = (i: number) => {
    setIndex(i)
    heading.current?.focus()
  }

  const total = attempt.questions.length
  const question = attempt.questions[index]
  const answer = answers[question.questionId]
  const answered = attempt.questions.filter((q) => answers[q.questionId].choiceIds.length > 0).length
  const multiple = question.type === 'multiple'
  const over = deadline !== null && now >= deadline
  const toggle = (id: string) => {
    const choiceIds = !multiple
      ? [id]
      : answer.choiceIds.includes(id)
        ? answer.choiceIds.filter((c) => c !== id)
        : [...answer.choiceIds, id]
    save(question.questionId, { ...answer, choiceIds })
  }

  return (
    <div className="stack narrow">
      <h1>{attempt.title}</h1>
      <div className={quiz.meta}>
        <h2 ref={heading} tabIndex={-1}>
          Pregunta {index + 1} de {total}
        </h2>
        <p className="muted">{answered} respondidas</p>
        {deadline !== null && (
          <p role="timer">Tiempo restante {formatDuration(Math.max(0, (deadline - now) / 1000))}</p>
        )}
      </div>
      <section className="card stack" aria-label="Pregunta">
        <div id="enunciado">
          <Markdown text={question.stem} />
        </div>
        {multiple && <p className="muted">Marca todas las respuestas correctas.</p>}
        <ul className={quiz.options} role="group" aria-labelledby="enunciado">
          {question.choices.map((c) => {
            const selected = answer.choiceIds.includes(c.id)
            return (
              <li key={c.id} role="presentation">
                <label className={`${quiz.option} ${selected ? quiz.selected : ''}`}>
                  <input
                    type={multiple ? 'checkbox' : 'radio'}
                    name={question.questionId}
                    checked={selected}
                    disabled={submitting || over}
                    onChange={() => toggle(c.id)}
                  />
                  <span>{c.text}</span>
                </label>
              </li>
            )
          })}
        </ul>
      </section>
      {error && (
        <p role="alert" className="notice notice-bad">
          {error}
        </p>
      )}
      <div className="row">
        <button type="button" className="btn" disabled={index === 0} onClick={() => goTo(index - 1)}>
          Anterior
        </button>
        <button
          type="button"
          className={index === total - 1 ? 'btn' : 'btn btn-primary'}
          disabled={index === total - 1}
          onClick={() => goTo(index + 1)}
        >
          Siguiente
        </button>
        <button
          type="button"
          className="btn"
          aria-pressed={answer.flagged}
          disabled={submitting || over}
          onClick={() => save(question.questionId, { ...answer, flagged: !answer.flagged })}
        >
          {answer.flagged ? 'Quitar marca' : 'Marcar para revisar'}
        </button>
        <button
          type="button"
          className={index === total - 1 ? 'btn btn-primary' : 'btn'}
          disabled={submitting}
          onClick={() => setConfirming(true)}
        >
          {submitting ? 'Entregando…' : 'Entregar'}
        </button>
      </div>
      {confirming && !submitting && (
        <div role="alertdialog" aria-labelledby="entregar" className="card stack">
          <h2 id="entregar">¿Entregar la evaluación?</h2>
          <p>
            Respondiste {answered} de {total} preguntas. Después de entregar no podrás cambiarlas.
          </p>
          <div className="row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setConfirming(false)
                void submit(over)
              }}
            >
              Sí, entregar
            </button>
            <button type="button" className="btn" onClick={() => setConfirming(false)}>
              Seguir respondiendo
            </button>
          </div>
        </div>
      )}
      <details className={`card ${styles.module}`}>
        <summary>Ir a una pregunta</summary>
        <ol className={`${styles.map} ${styles.moduleBody}`}>
          {attempt.questions.map((q, i) => {
            const a = answers[q.questionId]
            const state = [a.choiceIds.length > 0 ? 'respondida' : 'sin responder', a.flagged ? 'marcada' : '']
            return (
              <li key={q.questionId}>
                <button
                  type="button"
                  className={[
                    styles.mapButton,
                    a.choiceIds.length > 0 ? styles.answered : '',
                    a.flagged ? styles.flagged : '',
                    i === index ? styles.current : '',
                  ].join(' ')}
                  aria-current={i === index ? 'true' : undefined}
                  aria-label={`Pregunta ${i + 1}, ${state.filter(Boolean).join(', ')}`}
                  onClick={() => goTo(i)}
                >
                  {i + 1}
                </button>
              </li>
            )
          })}
        </ol>
      </details>
    </div>
  )
}

function Result({ attempt, onAgain }: { attempt: AttemptView; onAgain: () => void }) {
  return (
    <>
      <h1>Resultado: {attempt.title}</h1>
      {attempt.status === 'EXPIRED_GRADED' && <p className="notice">Se acabó el tiempo. Se calificó lo que alcanzaste a guardar.</p>}
      <section className="card" aria-label="Resultado">
        <p className={quiz.score}>{formatRatio(attempt.score ?? 0)}</p>
        <p className={`notice ${attempt.passed ? 'notice-ok' : 'notice-bad'}`}>
          {attempt.passed ? 'Aprobaste.' : 'No alcanzaste el mínimo.'} Se aprueba con {formatRatio(attempt.passingScore)}.
        </p>
        <p className="muted">Es tu porcentaje de aciertos en este curso, no una puntuación oficial.</p>
        <div className="row">
          {attempt.certificateId && (
            <Link className="btn btn-primary" to={`/certificado/${attempt.certificateId}`}>
              Ver certificado
            </Link>
          )}
          <button type="button" className="btn" onClick={onAgain}>
            Intentar de nuevo
          </button>
        </div>
      </section>
      {attempt.byDomain && (
        <section aria-labelledby="por-tema">
          <h2 id="por-tema">Por tema</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Tema</th>
                  <th scope="col">Correctas</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(attempt.byDomain).map(([name, d]) => (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    <td>
                      {d.correct} de {d.total}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <section aria-labelledby="revision">
        <h2 id="revision">Revisión</h2>
        <ol className={quiz.review}>
          {attempt.questions.map((q) => (
            <ReviewItem key={q.questionId} question={q} />
          ))}
        </ol>
      </section>
    </>
  )
}

export function ReviewItem({ question }: { question: AttemptQuestion }) {
  const mine = question.answer?.choiceIds ?? []
  return (
    <li className="card">
      <Markdown text={question.stem} />
      <ul className={quiz.options}>
        {question.choices.map((c) => {
          const chosen = mine.includes(c.id)
          return (
            <li key={c.id} className={`${quiz.option} ${c.correct ? quiz.right : chosen ? quiz.wrong : ''}`}>
              <span>
                {c.text}
                {c.rationale && ` ${c.rationale}`}
              </span>
              {(c.correct || chosen) && (
                <strong className={quiz.tag}>
                  {[c.correct ? 'Correcta' : 'Incorrecta', chosen ? 'tu respuesta' : ''].filter(Boolean).join(', ')}
                </strong>
              )}
            </li>
          )
        })}
      </ul>
      {mine.length === 0 && <p className="muted">Sin responder.</p>}
      {question.explanation && <p>{question.explanation}</p>}
      {question.reference && <p className="muted">{question.reference}</p>}
    </li>
  )
}
