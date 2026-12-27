import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import BankInPreparation from '../components/BankInPreparation'
import CertPicker from '../components/CertPicker'
import { applyAnswersToStats } from '../engines/analytics'
import {
  autoFinishIfExpired,
  buildExam,
  elapsedSec,
  finishExam,
  isExpired,
  planExam,
  recordFinishedExam,
  remainingSec,
  reviewExam,
  startExam,
  type DurationSource,
  type FinishedExam,
} from '../engines/exam'
import { goTo, setAnswer, toggleMarked } from '../engines/quiz'
import { useCertParam } from '../hooks/useCertParam'
import LanguageSelector from '../components/LanguageSelector'
import { useLocalizedBank, type LocaleState } from '../hooks/useLocalizedBank'
import { isInsufficient, type ResolvedCert } from '../lib/activeBank'
import { formatCount, formatDateTime, formatDuration, formatPercent, NO_DATA, PERCENT_DISCLAIMER } from '../lib/format'
import type { LoadedBank } from '../services/bankService'
import { loadProgress, loadExams, saveExams, saveProgress } from '../services/storage'
import type { ExamRecord, ExamsState, QuizSession } from '../types/progress'
import type { Question } from '../types/question'
import styles from './Simulacro.module.css'

const randomSeed = () => Math.floor(Math.random() * 2 ** 31)

export default function Simulacro() {
  const { status, message, retry, cert, list, setCert } = useCertParam()
  return (
    <div className="stack narrow">
      <h1>Simulacro</h1>
      {status === 'loading' && <p role="status">Cargando catálogo…</p>}
      {status === 'error' && (
        <p role="alert" className="notice notice-bad">
          No se pudieron cargar los conteos del catálogo: {message}{' '}
          <button type="button" className="btn" onClick={retry}>
            Reintentar
          </button>
        </p>
      )}
      {status === 'ready' && !cert && <BankInPreparation action="Comenzar simulacro" />}
      {cert && (
        <>
          <CertPicker list={list} value={cert.id} onChange={setCert} />
          <ExamLoader key={cert.id} cert={cert} />
        </>
      )}
    </div>
  )
}

function ExamLoader({ cert }: { cert: ResolvedCert }) {
  const bank = useLocalizedBank(cert.bankId, cert.bankVersion, cert.id)
  if (bank.status === 'loading') return <p role="status">Cargando preguntas…</p>
  if (bank.status === 'error') {
    return (
      <p role="alert" className="notice notice-bad">
        No se pudo cargar el banco de {cert.code}: {bank.message}{' '}
        <button type="button" className="btn" onClick={bank.retry}>
          Reintentar
        </button>
      </p>
    )
  }
  if (bank.status !== 'ready') return null
  if (isInsufficient(bank.data.questions.length)) return <BankInPreparation action="Comenzar simulacro" code={cert.code} />
  return (
    <>
      <LanguageSelector locale={bank.locale} />
      <ExamHome cert={cert} bank={bank.data} locale={bank.locale} />
    </>
  )
}

function ExamHome({ cert, bank, locale }: { cert: ResolvedCert; bank: LoadedBank
  locale: LocaleState }) {
  const [state, setState] = useState<ExamsState>(() => loadExams(cert.id, undefined, cert.scope))
  const persist = useCallback(
    (next: ExamsState) => {
      setState(next)
      saveExams(next, undefined, cert.scope)
    },
    [cert.scope],
  )

  const active = state.active
  if (!active) return <ExamSetup cert={cert} bank={bank} state={state} persist={persist} locale={locale} />

  const byId = new Map(bank.questions.map((q) => [q.questionId, q]))
  const questions = active.questionIds.flatMap((id) => {
    const q = byId.get(id)
    return q ? [q] : []
  })
  if (questions.length === 0) {
    return (
      <div className="stack">
        <p role="alert" className="notice notice-bad">
          Las preguntas de este simulacro ya no están en el banco.
        </p>
        <button type="button" className="btn" onClick={() => persist({ ...state, active: null, durationSource: null })}>
          Descartar simulacro
        </button>
      </div>
    )
  }
  if (active.finishedAt) {
    return (
      <ExamResults
        cert={cert}
        session={active}
        questions={questions}
        locale={locale}
        source={state.durationSource}
        onNew={() => persist({ ...state, active: null, durationSource: null })}
      />
    )
  }
  return <ExamRunner cert={cert} state={state} questions={questions} persist={persist} locale={locale} />
}

/* ---------- setup ---------- */

interface SetupProps {
  cert: ResolvedCert
  bank: LoadedBank
  locale: LocaleState
  state: ExamsState
  persist: (s: ExamsState) => void
}

function ExamSetup({ cert, bank, state, persist, locale }: SetupProps) {
  const official = cert.exam
  const officialCount = official?.questionCount ?? null
  const officialMinutes = official?.durationMinutes ?? null
  const [countText, setCountText] = useState(String(officialCount ?? 30))
  const [minutesText, setMinutesText] = useState('')

  const parsedCount = Number.parseInt(countText, 10)
  const count = Number.isFinite(parsedCount) && parsedCount > 0 ? parsedCount : 0
  const plan = planExam(bank.questions, cert.domains, count)
  const userMinutes = Number.parseInt(minutesText, 10)
  const validUserMinutes = Number.isFinite(userMinutes) && userMinutes > 0 ? userMinutes : null

  // Official duration scales with the number of questions of a partial exam. Without an official duration
  // there is no limit, unless the learner chooses a practice duration.
  let durationSec: number | null = null
  let source: DurationSource | null = null
  if (officialMinutes !== null) {
    durationSec = Math.round((officialMinutes * 60 * count) / (officialCount ?? count))
    source = 'official'
  } else if (validUserMinutes !== null) {
    durationSec = validUserMinutes * 60
    source = 'user'
  }

  const start = (e: FormEvent) => {
    e.preventDefault()
    if (!plan.sufficient) return
    const seed = randomSeed()
    const now = new Date()
    const built = buildExam(bank.questions, cert.domains, { count, seed })
    if (!built.plan.sufficient) return
    const session = startExam({
      id: `${now.getTime().toString(36)}-${seed.toString(36)}`,
      certId: cert.id,
      questions: built.questions,
      seed,
      now,
      durationSec,
    })
    persist({ ...state, active: session, durationSource: source })
  }

  return (
    <div className="stack">
      <section className="card stack" aria-labelledby="ref-oficial">
        <h2 id="ref-oficial">Parámetros del examen real de {cert.code}</h2>
        <dl>
          <dt>Preguntas</dt>
          <dd>{formatCount(officialCount)}</dd>
          <dt>Duración oficial</dt>
          <dd>{officialMinutes === null ? NO_DATA : `${officialMinutes} min`}</dd>
          <dt>Puntuación mínima</dt>
          <dd>{official?.passingScore == null ? NO_DATA : `${official.passingScore} (escala del proveedor)`}</dd>
        </dl>
        <p className="muted">
          Este simulacro usa los pesos oficiales de los dominios. El resultado es un {PERCENT_DISCLAIMER} y no indica
          si aprobarías el examen real.
        </p>
      </section>

      <form onSubmit={start} noValidate className="card stack" aria-label="Configurar simulacro">
        <div className="field">
          <label htmlFor="exam-count">Número de preguntas</label>
          <input
            id="exam-count"
            type="number"
            min={1}
            value={countText}
            onChange={(e) => setCountText(e.target.value)}
          />
          {officialCount !== null && count !== officialCount && (
            <span className="muted">Simulacro parcial: el examen real tiene {officialCount} preguntas.</span>
          )}
        </div>

        {officialMinutes !== null ? (
          <p>
            Tiempo: {formatDuration(durationSec ?? 0)} (duración oficial, proporcional al número de preguntas).
          </p>
        ) : (
          <div className="field">
            <label htmlFor="exam-minutes">Duración de práctica en minutos (opcional)</label>
            <input
              id="exam-minutes"
              type="number"
              min={1}
              value={minutesText}
              onChange={(e) => setMinutesText(e.target.value)}
            />
            <span className="muted">
              Duración oficial: {NO_DATA}. Si dejas el campo vacío no hay límite y solo se mide el tiempo transcurrido.
              Un valor escrito aquí lo eliges tú y no es oficial.
            </span>
          </div>
        )}

        <div className="table-wrap">
          <table>
            <caption className="visually-hidden">Preguntas por dominio</caption>
            <thead>
              <tr>
                <th scope="col">Dominio</th>
                <th scope="col">Peso</th>
                <th scope="col">Preguntas del simulacro</th>
                <th scope="col">Disponibles en el banco</th>
              </tr>
            </thead>
            <tbody>
              {plan.quotas.map((q) => (
                <tr key={q.domainId}>
                  <th scope="row">{locale.domainName(cert, q.domainId)}</th>
                  <td>{q.weightPercent} %</td>
                  <td>{q.quota}</td>
                  <td>{q.available}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {count === 0 && <p className="notice">Escribe un número de preguntas mayor que 0.</p>}
        {count > 0 && !plan.sufficient && (
          <p role="alert" className="notice notice-bad">
            Banco insuficiente para simulacro de {count} preguntas:{' '}
            {plan.shortfall.map((s) => `${locale.domainName(cert, s.domainId)} tiene ${s.available} de ${s.quota} necesarias`).join('; ')}.
            Reduce el número de preguntas.
          </p>
        )}

        <div>
          <button type="submit" className="btn btn-primary" disabled={!plan.sufficient}>
            Comenzar simulacro ({plan.sufficient ? count : 0} preguntas)
          </button>
        </div>
      </form>

      <ExamHistory cert={cert} history={state.history} />
    </div>
  )
}

function ExamHistory({ cert, history }: { cert: ResolvedCert; history: ExamRecord[] }) {
  const rows = [...history].reverse()
  return (
    <section aria-labelledby="hist-sim">
      <h2 id="hist-sim">Historial de simulacros de {cert.code}</h2>
      {rows.length === 0 ? (
        <p>{NO_DATA}: todavía no hay simulacros finalizados.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <caption className="visually-hidden">Simulacros finalizados</caption>
            <thead>
              <tr>
                <th scope="col">Fecha</th>
                <th scope="col">Preguntas</th>
                <th scope="col">Correctas</th>
                <th scope="col">Porcentaje de aciertos</th>
                <th scope="col">Tiempo usado</th>
                <th scope="col">Cierre</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{formatDateTime(r.finishedAt)}</td>
                  <td>{r.total}</td>
                  <td>{r.correct}</td>
                  <td>{formatPercent(r.percent)}</td>
                  <td>{formatDuration(elapsedSec({ startedAt: r.startedAt, finishedAt: r.finishedAt }, 0))}</td>
                  <td>{r.autoFinished ? 'Tiempo agotado' : 'Finalizado por ti'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="muted">Los porcentajes son un {PERCENT_DISCLAIMER}.</p>
    </section>
  )
}

/* ---------- runner ---------- */

interface RunnerProps {
  cert: ResolvedCert
  state: ExamsState
  questions: Question[]
  persist: (s: ExamsState) => void
  locale: LocaleState
}

function ExamRunner({ cert, state, questions, persist, locale }: RunnerProps) {
  const session = state.active as QuizSession
  const [now, setNow] = useState(() => Date.now())
  const [confirming, setConfirming] = useState(false)
  const done = useRef(false)

  const update = (next: QuizSession) => persist({ ...state, active: next })

  const conclude = useCallback(
    (finished: FinishedExam) => {
      if (done.current) return
      done.current = true
      const progress = loadProgress(cert.id, undefined, cert.scope)
      saveProgress(
        {
          ...progress,
          stats: applyAnswersToStats(progress.stats, questions, finished.session.answers, new Date(finished.session.finishedAt as string)),
          history: [...progress.history, finished.summary],
        },
        undefined,
        cert.scope,
      )
      setConfirming(false)
      persist(recordFinishedExam(state, finished))
    },
    [cert.id, cert.scope, questions, persist, state],
  )

  const finishNow = () => conclude(finishExam(session, questions, new Date(), state.durationSource))

  useEffect(() => {
    const tick = () => {
      const t = Date.now()
      setNow(t)
      const auto = autoFinishIfExpired(session, questions, new Date(t), state.durationSource)
      if (auto) conclude(auto)
    }
    const first = window.setTimeout(tick, 0)
    const id = window.setInterval(tick, 1000)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(id)
    }
  }, [session, questions, state.durationSource, conclude])

  const index = Math.min(session.currentIndex, questions.length - 1)
  const question = questions[index]
  const id = question.questionId
  const selected = session.answers[id] ?? []
  const isMultiple = question.questionType === 'multiple'
  const answeredCount = questions.filter((q) => (session.answers[q.questionId] ?? []).length > 0).length
  const left = remainingSec(session, now)
  const timerLabel =
    left !== null ? `Tiempo restante ${formatDuration(left)}` : `Tiempo transcurrido ${formatDuration(elapsedSec(session, now))}`
  const order = session.optionOrder[id] ?? question.options.map((o) => o.id)
  const shown = locale.view(question)
  const optionsById = new Map(shown.options.map((o) => [o.id, o]))

  const toggleOption = (optionId: string) => {
    if (isExpired(session, now)) return
    const next = isMultiple
      ? selected.includes(optionId)
        ? selected.filter((s) => s !== optionId)
        : [...selected, optionId]
      : [optionId]
    update(setAnswer(session, id, next))
  }

  return (
    <div className="stack">
      <h2>{`${cert.code}: simulacro`}</h2>
      <div className={styles.meta}>
        <p>
          <strong>
            Pregunta {index + 1} de {questions.length}
          </strong>
        </p>
        <p className={styles.timer} role="timer">
          {timerLabel}
        </p>
      </div>
      <div>
        <progress
          max={questions.length}
          value={answeredCount}
          aria-label={`Progreso: ${answeredCount} de ${questions.length} respondidas`}
        />{' '}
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
              return (
                <li key={optionId}>
                  <label className={`${styles.option} ${isSelected ? styles.selected : ''}`}>
                    <input
                      type={isMultiple ? 'checkbox' : 'radio'}
                      name={`exam-${id}`}
                      checked={isSelected}
                      onChange={() => toggleOption(optionId)}
                    />
                    <span>{option.text}</span>
                  </label>
                </li>
              )
            })}
          </ul>
        </fieldset>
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
        <button
          type="button"
          className={index === questions.length - 1 ? 'btn btn-primary' : 'btn'}
          onClick={() => setConfirming(true)}
        >
          Finalizar simulacro
        </button>
      </div>

      <nav aria-label="Navegador de preguntas" className="stack">
        <ul className={styles.nav}>
          {questions.map((q, i) => {
            const answered = (session.answers[q.questionId] ?? []).length > 0
            const marked = session.marked.includes(q.questionId)
            const cls = [styles.navButton, answered ? styles.answered : '', marked ? styles.marked : '', i === index ? styles.current : '']
            return (
              <li key={q.questionId}>
                <button
                  type="button"
                  className={cls.join(' ')}
                  aria-current={i === index ? 'step' : undefined}
                  aria-label={`Ir a la pregunta ${i + 1}${answered ? ', respondida' : ', sin responder'}${marked ? ', marcada para revisar' : ''}`}
                  onClick={() => update(goTo(session, i))}
                >
                  {i + 1}
                </button>
              </li>
            )
          })}
        </ul>
        <p className={`muted ${styles.legend}`}>
          <span>Círculo relleno: respondida.</span>
          <span>Borde punteado: marcada para revisar.</span>
        </p>
      </nav>
      {session.marked.length > 0 && <p className="muted">Marcadas para revisar: {session.marked.length}.</p>}

      {confirming && (
        <div role="alertdialog" aria-labelledby="confirmar-sim" className="card stack">
          <h2 id="confirmar-sim">¿Finalizar el simulacro?</h2>
          <p>
            Has respondido {answeredCount} de {questions.length} preguntas.
            {answeredCount < questions.length && ` Quedan ${questions.length - answeredCount} sin responder.`}
            {session.marked.length > 0 && ` Tienes ${session.marked.length} marcadas para revisar.`}
          </p>
          <div className="row">
            <button type="button" className="btn btn-primary" onClick={finishNow}>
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

/* ---------- results and review ---------- */

type ReviewFilter = 'todas' | 'incorrectas' | 'sin-responder' | 'marcadas'

interface ResultsProps {
  cert: ResolvedCert
  session: QuizSession
  questions: Question[]
  locale: LocaleState
  source: DurationSource | null
  onNew: () => void
}

function ExamResults({ cert, session, questions, locale, source, onNew }: ResultsProps) {
  const [filter, setFilter] = useState<ReviewFilter>('incorrectas')
  const { record } = finishExam(session, questions, new Date(session.finishedAt as string), source)
  const review = reviewExam(session, questions)
  const shown = review.filter((r) =>
    filter === 'todas'
      ? true
      : filter === 'incorrectas'
        ? r.answered && !r.correct
        : filter === 'sin-responder'
          ? !r.answered
          : r.marked,
  )
  const text = (q: Question, ids: readonly string[]) =>
    ids.map((i) => q.options.find((o) => o.id === i)?.text).filter((t): t is string => t !== undefined)

  return (
    <div className="stack">
      <h2>Resultados del simulacro: {cert.code}</h2>
      <section className="card" aria-label="Resultado">
        <p className={styles.score}>{formatPercent(record.percent)}</p>
        <p>{PERCENT_DISCLAIMER}.</p>
        <p>
          {record.correct} correctas de {record.total}. Respondidas: {record.answered}. Sin responder:{' '}
          {record.total - record.answered}.
        </p>
        <p>
          Tiempo usado: {formatDuration(elapsedSec(session, 0))}.{' '}
          {record.durationSec === null
            ? 'Sin límite de tiempo.'
            : `Límite: ${formatDuration(record.durationSec)} (${record.durationSource === 'official' ? 'duración oficial' : 'elegido por ti, no oficial'}).`}{' '}
          {record.autoFinished && <strong>El simulacro se cerró porque se agotó el tiempo.</strong>}
        </p>
        <p className="muted">No se indica aprobado o reprobado: este resultado no es una puntuación oficial.</p>
      </section>

      <section aria-labelledby="sim-dominio">
        <h3 id="sim-dominio">Por dominio</h3>
        <div className="table-wrap">
          <table>
            <caption className="visually-hidden">Resultados por dominio</caption>
            <thead>
              <tr>
                <th scope="col">Dominio</th>
                <th scope="col">Correctas</th>
                <th scope="col">Porcentaje de aciertos</th>
              </tr>
            </thead>
            <tbody>
              {record.byDomain.map((d) => (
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

      <section aria-labelledby="sim-revision">
        <h3 id="sim-revision">Revisión de preguntas</h3>
        <div className="field">
          <label htmlFor="review-filter">Mostrar</label>
          <select id="review-filter" value={filter} onChange={(e) => setFilter(e.target.value as ReviewFilter)}>
            <option value="incorrectas">Incorrectas</option>
            <option value="sin-responder">Sin responder</option>
            <option value="marcadas">Marcadas para revisar</option>
            <option value="todas">Todas</option>
          </select>
        </div>
        <p className="muted">{shown.length} preguntas en esta vista.</p>
        <ol className={styles.review}>
          {shown.map((r) => (
            <li key={r.question.questionId} className="card stack">
              <p className={styles.question}>{locale.view(r.question).question}</p>
              <p>
                <strong>Tu respuesta:</strong> {r.answered ? text(locale.view(r.question), r.selected).join(' | ') : 'Sin responder'}{' '}
                {r.answered && <span>({r.correct ? 'correcta' : 'incorrecta'})</span>}
                {r.marked && <span> · Marcada para revisar</span>}
              </p>
              <p>
                <strong>Respuesta correcta:</strong> {text(locale.view(r.question), r.question.correctAnswers).join(' | ')}
              </p>
              <p className="muted explanation">{locale.view(r.question).explanation ?? 'Sin explicación disponible.'}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="row">
        <button type="button" className="btn btn-primary" onClick={onNew}>
          Nuevo simulacro
        </button>
      </div>
    </div>
  )
}
