import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { applyAnswersToStats } from '../engines/analytics'
import { checkAnswer, finishSession, goTo, setAnswer, toggleMarked } from '../engines/quiz'
import { isAnswerCorrect, scoreByDomain } from '../engines/scoring'
import LanguageSelector from '../components/LanguageSelector'
import { useLocalizedBank, type LocaleState } from '../hooks/useLocalizedBank'
import { useResolvedCerts } from '../hooks/useResolvedCerts'
import type { ResolvedCert } from '../lib/activeBank'
import { formatDuration, formatPercent, PERCENT_DISCLAIMER } from '../lib/format'
import type { LoadedBank } from '../services/bankService'
import {
  clearSession,
  loadFavorites,
  loadProgress,
  loadSession,
  saveFavorites,
  saveProgress,
  saveSession,
} from '../services/storage'
import type { QuizSession } from '../types/progress'
import type { Question } from '../types/question'
import NotFound from './NotFound'
import styles from './Quiz.module.css'

export default function Quiz() {
  const { certId = '' } = useParams()
  const resolved = useResolvedCerts()
  if (resolved.status === 'loading') return <p role="status">Cargando catálogo…</p>
  if (resolved.status === 'error') {
    return (
      <p role="alert" className="notice notice-bad">
        No se pudieron cargar los conteos del catálogo: {resolved.message}
      </p>
    )
  }
  const cert = resolved.certs.find((c) => c.id === certId)
  if (!cert || !cert.bankId) return <NotFound />
  return <QuizLoader key={cert.id} cert={cert} />
}

function QuizLoader({ cert }: { cert: ResolvedCert }) {
  const bank = useLocalizedBank(cert.bankId, cert.bankVersion, cert.id)
  const [session, setSession] = useState<QuizSession | null>(() => loadSession(cert.id, undefined, cert.scope))

  if (!session) {
    return (
      <div className="stack narrow">
        <h1>Quiz</h1>
        <p className="notice">No hay una sesión activa para {cert.code}.</p>
        <Link className="btn btn-primary" to={`/practica?cert=${cert.id}`}>
          Ir a Práctica
        </Link>
      </div>
    )
  }
  if (bank.status === 'loading') return <p role="status">Cargando preguntas…</p>
  if (bank.status === 'error') {
    return (
      <p role="alert" className="notice notice-bad">
        No se pudo cargar el banco: {bank.message}
      </p>
    )
  }
  if (bank.status !== 'ready') return null
  return (
    <>
      <LanguageSelector locale={bank.locale} />
      <QuizRunner cert={cert} bank={bank.data} session={session} setSession={setSession} locale={bank.locale} />
    </>
  )
}

interface RunnerProps {
  cert: ResolvedCert
  bank: LoadedBank
  session: QuizSession
  setSession: (s: QuizSession | null) => void
  locale: LocaleState
}

function QuizRunner({ cert, bank, session, setSession, locale }: RunnerProps) {
  const navigate = useNavigate()
  const [favorites, setFavorites] = useState(() => loadFavorites(cert.id, undefined, cert.scope))
  const [confirming, setConfirming] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  const byId = new Map(bank.questions.map((q) => [q.questionId, q]))
  const questions = session.questionIds.flatMap((id) => {
    const q = byId.get(id)
    return q ? [q] : []
  })

  const update = useCallback(
    (next: QuizSession) => {
      setSession(next)
      saveSession(next, undefined, cert.scope)
    },
    [setSession, cert.scope],
  )

  const finish = useCallback(() => {
    const finishedAt = new Date()
    const { session: done, summary } = finishSession(session, questions, finishedAt)
    const progress = loadProgress(cert.id, undefined, cert.scope)
    saveProgress(
      {
        ...progress,
        stats: applyAnswersToStats(progress.stats, questions, session.answers, finishedAt),
        history: [...progress.history, summary],
      },
      undefined,
      cert.scope,
    )
    setConfirming(false)
    update(done)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, bank, cert.id, cert.scope, update])

  const startedMs = Date.parse(session.startedAt)
  const limit = session.timeLimitSec
  const running = session.finishedAt === null

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      const t = Date.now()
      setNow(t)
      if (limit !== null && (t - startedMs) / 1000 >= limit) finish()
    }, 1000)
    return () => window.clearInterval(id)
  }, [running, limit, startedMs, finish])

  if (questions.length === 0) {
    return (
      <div className="stack narrow">
        <h1>Quiz</h1>
        <p role="alert" className="notice notice-bad">
          Las preguntas de esta sesión ya no están en el banco.
        </p>
        <button
          type="button"
          className="btn"
          onClick={() => {
            clearSession(cert.id, undefined, cert.scope)
            setSession(null)
          }}
        >
          Descartar sesión
        </button>
      </div>
    )
  }

  if (session.finishedAt) {
    return (
      <Results
        cert={cert}
        session={session}
        questions={questions}
        locale={locale}
        onNew={() => {
          clearSession(cert.id, undefined, cert.scope)
          navigate(`/practica?cert=${cert.id}`)
        }}
      />
    )
  }

  const index = Math.min(session.currentIndex, questions.length - 1)
  const question = questions[index]
  const id = question.questionId
  const selected = session.answers[id] ?? []
  const isPractice = session.mode === 'practice'
  const checked = isPractice && session.checked.includes(id)
  const answeredCount = questions.filter((q) => (session.answers[q.questionId] ?? []).length > 0).length
  const elapsed = Math.max(0, (now - startedMs) / 1000)
  const timerLabel =
    limit !== null ? `Tiempo restante ${formatDuration(limit - elapsed)}` : `Tiempo ${formatDuration(elapsed)}`
  const isFavorite = favorites.includes(id)
  const isMultiple = question.questionType === 'multiple'

  const toggleOption = (optionId: string) => {
    if (checked) return
    if (!isMultiple) {
      const next = setAnswer(session, id, [optionId])
      update(isPractice ? checkAnswer(next, id) : next)
      return
    }
    const nextSel = selected.includes(optionId) ? selected.filter((s) => s !== optionId) : [...selected, optionId]
    update(setAnswer(session, id, nextSel))
  }

  const toggleFavorite = () => {
    const next = isFavorite ? favorites.filter((f) => f !== id) : [...favorites, id]
    setFavorites(next)
    saveFavorites(cert.id, next, undefined, cert.scope)
  }

  const order = session.optionOrder[id] ?? question.options.map((o) => o.id)
  const shown = locale.view(question)
  const optionsById = new Map(shown.options.map((o) => [o.id, o]))
  const correct = isAnswerCorrect(question, selected)

  return (
    <div className="stack narrow">
      <h1>{`${cert.code}: ${isPractice ? 'práctica' : 'simulacro'}`}</h1>

      <div className={styles.meta}>
        <p className={styles.position}>
          Pregunta {index + 1} de {questions.length}
        </p>
        <p className="muted" role="timer">
          {timerLabel}
        </p>
      </div>
      <div className={styles.progress}>
        <progress
          max={questions.length}
          value={answeredCount}
          aria-label={`Progreso: ${answeredCount} de ${questions.length} respondidas`}
        />
        <span className="muted">
          {answeredCount} de {questions.length} respondidas
        </span>
      </div>

      <section className="card stack" aria-label="Pregunta">
        <fieldset className={styles.fieldset}>
          <legend className={styles.question}>{shown.question}</legend>
          {isMultiple && <p className="muted">Esta pregunta tiene varias respuestas correctas.</p>}
          <ul className={styles.options}>
            {order.map((optionId) => {
              const option = optionsById.get(optionId)
              if (!option) return null
              const isSelected = selected.includes(optionId)
              const isRight = question.correctAnswers.includes(optionId)
              const cls = [styles.option, isSelected ? styles.selected : '']
              if (checked && isRight) cls.push(styles.right)
              if (checked && isSelected && !isRight) cls.push(styles.wrong)
              return (
                <li key={optionId}>
                  <label className={cls.join(' ')}>
                    <input
                      type={isMultiple ? 'checkbox' : 'radio'}
                      name={`q-${id}`}
                      checked={isSelected}
                      disabled={checked}
                      onChange={() => toggleOption(optionId)}
                    />
                    <span>{option.text}</span>
                    {checked && isRight && <strong className={styles.tag}>Correcta</strong>}
                    {checked && isSelected && !isRight && <strong className={styles.tag}>Tu respuesta (incorrecta)</strong>}
                  </label>
                </li>
              )
            })}
          </ul>
        </fieldset>

        {isPractice && !checked && isMultiple && (
          <div>
            <button
              type="button"
              className="btn btn-primary"
              disabled={selected.length === 0}
              onClick={() => update(checkAnswer(session, id))}
            >
              Comprobar respuesta
            </button>
          </div>
        )}

        {checked && (
          <div role="status" className={`notice ${correct ? 'notice-ok' : 'notice-bad'}`}>
            <p>
              <strong>{correct ? 'Correcto' : 'Incorrecto'}</strong>
            </p>
            <p className="explanation">{shown.explanation ?? 'Sin explicación disponible.'}</p>
          </div>
        )}
      </section>

      <div className="row">
        <button type="button" className="btn" disabled={index === 0} onClick={() => update(goTo(session, index - 1))}>
          Anterior
        </button>
        <button
          type="button"
          className={index === questions.length - 1 ? 'btn' : 'btn btn-primary'}
          disabled={index === questions.length - 1}
          onClick={() => update(goTo(session, index + 1))}
        >
          Siguiente
        </button>
        <button
          type="button"
          className="btn"
          aria-pressed={session.marked.includes(id)}
          onClick={() => update(toggleMarked(session, id))}
        >
          {session.marked.includes(id) ? 'Quitar marca de revisión' : 'Marcar para revisar'}
        </button>
        <button type="button" className="btn" aria-pressed={isFavorite} onClick={toggleFavorite}>
          {isFavorite ? 'Quitar de favoritas' : 'Añadir a favoritas'}
        </button>
        <button
          type="button"
          className={index === questions.length - 1 ? 'btn btn-primary' : 'btn'}
          onClick={() => setConfirming(true)}
        >
          Finalizar
        </button>
      </div>

      {session.marked.length > 0 && (
        <p className="muted">Marcadas para revisar: {session.marked.length}.</p>
      )}

      {confirming && (
        <div role="alertdialog" aria-labelledby="confirmar" className="card stack">
          <h2 id="confirmar">¿Finalizar la sesión?</h2>
          <p>
            Has respondido {answeredCount} de {questions.length} preguntas.
            {answeredCount < questions.length && ` Quedan ${questions.length - answeredCount} sin responder.`}
          </p>
          <div className="row">
            <button type="button" className="btn btn-primary" onClick={finish}>
              Confirmar y finalizar
            </button>
            <button type="button" className="btn" onClick={() => setConfirming(false)}>
              Seguir respondiendo
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

interface ResultsProps {
  cert: ResolvedCert
  session: QuizSession
  questions: Question[]
  locale: LocaleState
  onNew: () => void
}

function Results({ cert, session, questions, locale, onNew }: ResultsProps) {
  let correct = 0
  let answered = 0
  const review: Question[] = []
  for (const q of questions) {
    const sel = session.answers[q.questionId] ?? []
    if (sel.length > 0) answered += 1
    if (sel.length > 0 && isAnswerCorrect(q, sel)) correct += 1
    else review.push(q)
  }
  const total = questions.length
  const percent = total === 0 ? null : (correct / total) * 100
  const byDomain = scoreByDomain(questions, session.answers)

  return (
    <div className="stack narrow">
      <h1>Resultados: {cert.code}</h1>
      <section className="card" aria-label="Resultado">
        <p className={styles.score}>{formatPercent(percent)}</p>
        <p>{PERCENT_DISCLAIMER}.</p>
        <p>
          {correct} correctas de {total}. Respondidas: {answered}. Sin responder: {total - answered}.
        </p>
      </section>

      <section aria-labelledby="res-dominio">
        <h2 id="res-dominio">Por dominio</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Dominio</th>
                <th scope="col">Correctas</th>
                <th scope="col">Porcentaje de aciertos</th>
              </tr>
            </thead>
            <tbody>
              {byDomain.map((d) => (
                <tr key={d.domainId ?? 'none'}>
                  <th scope="row">{locale.domainName(cert, d.domainId)}</th>
                  <td>
                    {d.correct} de {d.total}
                  </td>
                  <td>{formatPercent(d.percent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="res-revision">
        <h2 id="res-revision">Revisión de respuestas incorrectas o sin responder ({review.length})</h2>
        {review.length === 0 && <p>No hay respuestas incorrectas.</p>}
        <ol className={styles.review}>
          {review.map((orig) => {
            const q = locale.view(orig)
            const sel = session.answers[q.questionId] ?? []
            const text = (ids: readonly string[]) =>
              ids
                .map((i) => q.options.find((o) => o.id === i)?.text)
                .filter((t): t is string => t !== undefined)
            const mine = text(sel)
            return (
              <li key={q.questionId} className="card stack">
                <p className={styles.question}>{q.question}</p>
                <p>
                  <strong>Tu respuesta:</strong> {mine.length ? mine.join(' | ') : 'Sin responder'}
                </p>
                <p>
                  <strong>Respuesta correcta:</strong> {text(q.correctAnswers).join(' | ')}
                </p>
                <p className="muted explanation">{q.explanation ?? 'Sin explicación disponible.'}</p>
              </li>
            )
          })}
        </ol>
      </section>

      <div className="row">
        {session.returnTo && (
          <Link className="btn btn-primary" to={session.returnTo}>
            Volver al curso
          </Link>
        )}
        <button type="button" className={session.returnTo ? 'btn' : 'btn btn-primary'} onClick={onNew}>
          Nueva sesión
        </button>
        <Link className="btn" to={`/panel/${cert.id}`}>
          Ver panel
        </Link>
      </div>
    </div>
  )
}
