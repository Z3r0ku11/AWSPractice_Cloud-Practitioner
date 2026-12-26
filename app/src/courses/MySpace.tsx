import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getCertification } from '../certifications'
import Emblem from '../components/Emblem'
import PagePanel from '../components/PagePanel'
import { computeDomainMetrics, weakestDomains } from '../engines/analytics'
import { useBank } from '../hooks/useData'
import { useResolvedCerts } from '../hooks/useResolvedCerts'
import type { ResolvedCert } from '../lib/activeBank'
import { formatPercent } from '../lib/format'
import { loadExams, loadProgress } from '../services/storage'
import { useAccess, type Access } from './access'
import { Expiry, Progress } from './CampusPages'
import { coursesConfig } from './config'
import styles from './courses.module.css'
import { formatClp, formatDate, formatLongDay, formatRatio, today } from './format'
import space from './MySpace.module.css'
import { daysLeft, EXPIRY_NOTICE_DAYS, nextStep, ORDER_STATUS, orderName, recentPending, toReview, weakTopics } from './spaceData'
import { outlineOf } from './outlines'
import type { CampusCourseResponse, DashboardResponse, GradesResponse, MeResponse, Order } from './types'
import { AccountBar, ErrorNotice, RequireSession } from './ui'
import { useApi } from './useApi'

const RECENT = 5

export function Campus() {
  return (
    <RequireSession title="Mi espacio">
      <MySpace />
    </RequireSession>
  )
}

/** The private page of each person: what comes next, results, dates that matter and purchases. Each part loads, and fails, on its own. */
function MySpace() {
  const access = useAccess()
  const me = useApi<MeResponse>('/api/me')
  const board = useApi<DashboardResponse>('/api/campus/dashboard')
  const grades = useApi<GradesResponse>('/api/me/grades')
  const [now] = useState(() => Date.now())

  const until = access.status === 'ready' ? access.practiceUntil : {}
  const practice = access.status === 'ready' ? access.practice : []
  const ended = Object.keys(until).filter((id) => !practice.includes(id))
  const courses = board.status === 'ready' ? board.data.courses : []
  const orders = me.status === 'ready' ? me.data.orders : []
  const hasTests = practice.length + ended.length > 0
  const empty = board.status === 'ready' && access.status === 'ready' && courses.length === 0 && !hasTests

  return (
    <div className="stack">
      <AccountBar />
      <PagePanel title="Mi espacio">
        {me.status === 'ready' && (
          <p className="lead">
            Hola, {me.data.user.name}.
          </p>
        )}
        <p>Tus cursos, resultados y compras en un solo lugar. Solo tú puedes ver esta página.</p>
        {me.status === 'ready' && <p className="muted">Ingresas con {me.data.user.email}</p>}
      </PagePanel>

      <Notices access={access} orders={orders} now={now} />

      {board.status === 'loading' && <p role="status">Cargando tus cursos…</p>}
      {board.status === 'error' && <ErrorNotice error={board.error} onRetry={board.retry} />}
      {empty && (
        <section>
          <h2>Empieza por un curso</h2>
          <p>Todavía no tienes cursos ni pruebas. Si acabas de pagar, espera unos minutos y actualiza esta página.</p>
          <Link className="btn btn-primary" to="/cursos">
            Ver cursos disponibles
          </Link>
        </section>
      )}
      {courses.length > 0 && (
        <section aria-labelledby="mis-cursos">
          <h2 id="mis-cursos">Mis cursos</h2>
          <div className={`grid ${styles.owned}`}>
            {courses.map((c) => (
              <CourseCard key={c.courseId} course={c} grades={grades.status === 'ready' ? grades.data : null} waiting={grades.status === 'loading'} />
            ))}
          </div>
        </section>
      )}

      {access.status === 'error' && <ErrorNotice error={access.error} onRetry={access.retry} />}
      {hasTests && (
        <section aria-labelledby="mis-pruebas">
          <h2 id="mis-pruebas">Mis pruebas de práctica</h2>
          <div className={`grid ${styles.owned}`}>
            {practice.map((id) => (
              <PracticeCard key={id} id={id} until={until[id]} />
            ))}
            {ended.map((id) => (
              <EndedCard key={id} id={id} until={until[id]} />
            ))}
          </div>
        </section>
      )}

      {courses.length > 0 && <Results state={grades} />}
      {me.status === 'loading' && <p role="status">Cargando tus compras…</p>}
      {me.status === 'error' && <ErrorNotice error={me.error} onRetry={me.retry} />}
      {me.status === 'ready' && courses.length > 0 && <Certificates items={me.data.certificates} />}
      {orders.length > 0 && <Orders orders={orders} />}
    </div>
  )
}

/** Only what needs attention. Nothing to say, nothing shown. */
function Notices({ access, orders, now }: { access: Access; orders: readonly Order[]; now: number }) {
  const ending =
    access.status === 'ready'
      ? access.practice
          .map((id) => ({ id, until: access.practiceUntil[id] }))
          .filter((p) => p.until && daysLeft(p.until, now) <= EXPIRY_NOTICE_DAYS)
      : []
  const pending = recentPending(orders, now)
  if (ending.length + pending.length === 0) return null
  return (
    <section aria-labelledby="importante" className="notice notice-info">
      <h2 id="importante" className={space.noticeTitle}>
        Importante
      </h2>
      <ul>
        {pending.map((o) => (
          <li key={o.orderId}>
            Tu compra de {orderName(o)} sigue sin confirmar. Si terminaste el pago, espera unos minutos antes de pagar otra vez.
          </li>
        ))}
        {ending.map(({ id, until }) => (
          <li key={id}>
            Tus pruebas de {getCertification(id)?.code ?? id} vencen el {formatDate(until)}. <Link to={`/practica?cert=${id}`}>Practicar ahora</Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

interface CourseCardProps {
  course: DashboardResponse['courses'][number]
  grades: GradesResponse | null
  /** The grades say which quizzes are done, so the next step waits for them. */
  waiting: boolean
}

function CourseCard({ course, grades, waiting }: CourseCardProps) {
  const { courseId, title, progress } = course
  const detail = useApi<CampusCourseResponse>(`/api/campus/courses/${encodeURIComponent(courseId)}`)
  const now = today()
  const home = `/campus/${courseId}`
  const data = detail.status === 'ready' && !waiting ? detail.data : null
  const step = data && nextStep(
    {
      courseId,
      data,
      grades,
      certificationId: outlineOf(courseId)?.certificationId,
      ticks: data.tickedBlockIds ? new Set(data.tickedBlockIds) : null,
      onTick: () => undefined,
    },
    now,
  )
  const next = step?.next
  return (
    <article className={`card ${styles.cardTop} ${space.card}`}>
      <div className={styles.identity}>
        <Emblem id={courseId} />
        <h3>{title}</h3>
      </div>
      <Progress progress={progress} />
      {next && (
        <div className={space.next}>
          <p className="muted">{next.date ? planText(next.date, now) : 'Sigue'}</p>
          <p className={space.nextTitle}>{next.title}</p>
        </div>
      )}
      {step && !next && <p>Terminaste todo el contenido. Puedes volver cuando quieras.</p>}
      {step && step.late > 0 && (
        <p>
          Tienes {step.late} {step.late === 1 ? 'bloque atrasado' : 'bloques atrasados'}. <Link to={home}>Reacomodar mi plan</Link>
        </p>
      )}
      {data?.personalPlan === null && next && (
        <p>
          <Link to={home}>
            Armar mi plan de estudio<span className="visually-hidden"> de {title}</span>
          </Link>
        </p>
      )}
      <Expiry enrollment={course.enrollment} />
      <div className="row">
        {next && (
          <Link className="btn btn-primary" to={next.to}>
            {progress.completed === 0 ? 'Empezar' : 'Continuar'}
            <span className="visually-hidden"> {title}</span>
          </Link>
        )}
        <Link className="btn" to={home}>
          Ver el curso<span className="visually-hidden"> {title}</span>
        </Link>
      </div>
    </article>
  )
}

function planText(date: string, now: string) {
  if (date === now) return 'Te toca hoy'
  return date < now ? `Estaba en tu plan para el ${formatLongDay(date)}` : `En tu plan, el ${formatLongDay(date)}`
}

function PracticeCard({ id, until }: { id: string; until?: string }) {
  const code = getCertification(id)?.code ?? id
  const cert = useResolvedCerts().certs.find((c) => c.id === id)
  return (
    <article className={`card ${styles.cardTop} ${space.card}`}>
      <div className={styles.identity}>
        <Emblem id={id} />
        <h3>{code}</h3>
      </div>
      {cert?.bankId && <PracticeResults cert={cert} />}
      {until && <p className="muted">Disponibles hasta el {formatDate(until)}</p>}
      <div className="row">
        <Link className="btn btn-primary" to={`/practica?cert=${id}`}>
          Practicar<span className="visually-hidden"> {code}</span>
        </Link>
        <Link className="btn" to={`/panel/${id}`}>
          Ver panel<span className="visually-hidden"> de {code}</span>
        </Link>
      </div>
    </article>
  )
}

/** Practice results live in this browser, not in the account. The bank is only asked for when there is something to sum up. */
function PracticeResults({ cert }: { cert: ResolvedCert }) {
  const [stats] = useState(() => loadProgress(cert.id, undefined, cert.scope).stats)
  const [lastExam] = useState(() => loadExams(cert.id, undefined, cert.scope).history.at(-1))
  const practised = Object.keys(stats).length > 0
  const bank = useBank(practised ? cert.bankId : null, cert.bankVersion, cert.id)
  if (!practised && !lastExam) return <p>Todavía no practicas en este navegador.</p>
  const weak =
    bank.status === 'ready'
      ? weakestDomains(computeDomainMetrics(bank.data.questions, stats, cert.domains)).filter((d) => (d.metrics.performance ?? 100) < 100)
      : []
  return (
    <>
      {lastExam && (
        <p>
          Último simulacro: <strong>{formatPercent(lastExam.percent)}</strong> de aciertos, el {formatDate(lastExam.finishedAt)}
        </p>
      )}
      {weak.length > 0 && (
        <div>
          <p className="muted">Para reforzar, según lo practicado en este navegador</p>
          <ul className={space.weak}>
            {weak.map((d) => (
              <li key={d.domainId}>
                <span>{d.name}</span> <strong>{formatPercent(d.metrics.performance)}</strong>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}

function EndedCard({ id, until }: { id: string; until: string }) {
  const code = getCertification(id)?.code ?? id
  return (
    <article className={`card ${styles.cardTop} ${space.card}`}>
      <div className={styles.identity}>
        <Emblem id={id} />
        <h3>{code}</h3>
      </div>
      <p className="muted">Vencieron el {formatDate(until)}</p>
      <div className="row">
        <Link className="btn" to={`/certificaciones/${id}`}>
          Volver a comprar<span className="visually-hidden"> {code}</span>
        </Link>
      </div>
    </article>
  )
}

function Results({ state }: { state: ReturnType<typeof useApi<GradesResponse>> }) {
  const grades = state.status === 'ready' ? state.data.grades : []
  const topics = weakTopics(grades)
  const review = toReview(grades)
  return (
    <section aria-labelledby="resultados">
      <h2 id="resultados">Mis resultados</h2>
      {state.status === 'loading' && <p role="status">Cargando tus resultados…</p>}
      {state.status === 'error' && <ErrorNotice error={state.error} onRetry={state.retry} />}
      {state.status === 'ready' && grades.length === 0 && <p>Aquí verás tus cuestionarios y simuladores cuando entregues el primero.</p>}
      {topics.length + review.length > 0 && (
        <div className={`card ${space.review}`}>
          {topics.length > 0 && (
            <div>
              <h3>Temas para reforzar</h3>
              <ul className={space.weak}>
                {topics.map((t) => (
                  <li key={`${t.courseId}|${t.topic}`}>
                    <span>{t.topic}</span> <strong>{formatRatio(t.correct / t.total)}</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {review.length > 0 && (
            <div>
              <h3>Evaluaciones por repetir</h3>
              <ul className={space.weak}>
                {review.map((g) => (
                  <li key={g.assessmentId}>
                    <Link to={`/campus/${g.courseId}/evaluacion/${g.assessmentId}`}>{g.title}</Link> <strong>{formatRatio(g.score)}</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
      {grades.length > 0 && (
        <>
          <ul className={space.records}>
            {grades.slice(0, RECENT).map((g) => (
              <li key={g.attemptId}>
                <div>
                  <p className={space.name}>{g.title}</p>
                  <p className="muted">{formatDate(g.submittedAt)}</p>
                </div>
                <span className={g.passed ? 'badge badge-ok' : 'badge badge-warn'}>{g.passed ? 'Aprobado' : 'Por mejorar'}</span>
                <strong className={space.figure}>{formatRatio(g.score)}</strong>
              </li>
            ))}
          </ul>
          <p className={space.after}>
            <Link to="/calificaciones">Ver todas mis calificaciones</Link>
          </p>
        </>
      )}
    </section>
  )
}

function Certificates({ items }: { items: MeResponse['certificates'] }) {
  const valid = items.filter((c) => c.status === 'VALID')
  return (
    <section aria-labelledby="certificados">
      <h2 id="certificados">Mis certificados</h2>
      {valid.length === 0 ? (
        <p>Aquí quedará el certificado de cada curso cuando apruebes su simulador final.</p>
      ) : (
        <ul className={space.records}>
          {valid.map((c) => (
            <li key={c.certificateId}>
              <div>
                <p className={space.name}>{c.courseTitle}</p>
                <p className="muted">Aprobado el {formatDate(c.approvedAt)}</p>
              </div>
              <Link className="btn" to={`/certificado/${c.certificateId}`}>
                Ver certificado<span className="visually-hidden"> de {c.courseTitle}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Orders({ orders }: { orders: readonly Order[] }) {
  const simulated = coursesConfig.simulatedLogin || orders.some((o) => o.simulated)
  return (
    <section aria-labelledby="compras">
      <h2 id="compras">Mis compras y pagos</h2>
      {simulated && <p className="notice notice-info">Los pagos de esta versión son simulados: no se cobró dinero.</p>}
      <ul className={space.records}>
        {[...orders]
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .map((o) => (
            <li key={o.orderId}>
              <div>
                <p className={space.name}>{orderName(o)}</p>
                <p className="muted">
                  {formatDate(o.createdAt)} · Orden {o.buyOrder}
                </p>
              </div>
              <span className={ORDER_STATUS[o.status]?.badge ?? 'badge'}>{ORDER_STATUS[o.status]?.label ?? o.status}</span>
              <strong className={space.figure}>{formatClp(o.totalClp)}</strong>
            </li>
          ))}
      </ul>
      <p className={space.after}>
        ¿Algo no calza con tu pago? <Link to="/contacto">Escríbenos</Link> con el número de orden.
      </p>
    </section>
  )
}
