import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getCertification } from '../certifications'
import Emblem from '../components/Emblem'
import { computeDomainMetrics, weakestDomains } from '../engines/analytics'
import { useBank } from '../hooks/useData'
import { useResolvedCerts } from '../hooks/useResolvedCerts'
import type { ResolvedCert } from '../lib/activeBank'
import { formatPercent } from '../lib/format'
import { loadExams, loadProgress } from '../services/storage'
import { Expiry, Progress } from './CampusPages'
import styles from './courses.module.css'
import { formatDate, formatLongDay, today } from './format'
import space from './MySpace.module.css'
import { outlineOf } from './outlines'
import { nextStep, type SpaceData } from './spaceData'
import type { CampusCourseResponse, DashboardResponse, GradesResponse } from './types'
import { ErrorNotice } from './ui'
import { useApi } from './useApi'

/** The courses of the person. `brief` is the version of the summary. */
export function CourseList({ board, grades, brief }: Pick<SpaceData, 'board' | 'grades'> & { brief?: boolean }) {
  if (board.status === 'error') return <ErrorNotice error={board.error} onRetry={board.retry} />
  if (board.status !== 'ready') return <p role="status">Cargando tus cursos…</p>
  if (board.data.courses.length === 0) {
    return (
      <>
        <p>Todavía no tienes cursos. Si acabas de inscribirte, espera unos minutos y actualiza esta página.</p>
        <Link className="btn btn-primary" to="/cursos">
          Ver cursos disponibles
        </Link>
      </>
    )
  }
  return (
    <div className={`grid ${brief ? space.brief : styles.owned}`}>
      {board.data.courses.map((c) => (
        <CourseCard key={c.courseId} course={c} grades={grades.status === 'ready' ? grades.data : null} waiting={grades.status === 'loading'} brief={brief} />
      ))}
    </div>
  )
}

export function PracticeList({ access }: Pick<SpaceData, 'access'>) {
  if (access.status === 'error') return <ErrorNotice error={access.error} onRetry={access.retry} />
  if (access.status !== 'ready') return <p role="status">Cargando tus pruebas…</p>
  const { practice, practiceUntil } = access
  const ended = Object.keys(practiceUntil).filter((id) => !practice.includes(id))
  if (practice.length + ended.length === 0) {
    return (
      <>
        <p>Todavía no tienes pruebas de práctica. Vienen con algunos cursos y también puedes inscribirte solo en ellas.</p>
        <Link className="btn btn-primary" to="/certificaciones">
          Ver certificaciones
        </Link>
      </>
    )
  }
  return (
    <div className={`grid ${styles.owned}`}>
      {practice.map((id) => (
        <PracticeCard key={id} id={id} until={practiceUntil[id]} />
      ))}
      {ended.map((id) => (
        <EndedCard key={id} id={id} until={practiceUntil[id]} />
      ))}
    </div>
  )
}

interface CourseCardProps {
  course: DashboardResponse['courses'][number]
  grades: GradesResponse | null
  /** The grades say which quizzes are done, so the next step waits for them. */
  waiting: boolean
  /** In the summary: only what comes next. */
  brief?: boolean
}

function CourseCard({ course, grades, waiting, brief = false }: CourseCardProps) {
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
        <h2>{title}</h2>
      </div>
      <Progress progress={progress} />
      {next && (
        <div className={space.next}>
          <p className="muted">{next.date ? planText(next.date, now) : 'Sigue'}</p>
          <p className={space.nextTitle}>{next.title}</p>
        </div>
      )}
      {step && !next && <p>Terminaste todo el contenido. Puedes volver cuando quieras.</p>}
      {!brief && step && step.late > 0 && (
        <p>
          Tienes {step.late} {step.late === 1 ? 'bloque atrasado' : 'bloques atrasados'}. <Link to={home}>Reacomodar mi plan</Link>
        </p>
      )}
      {!brief && data?.personalPlan === null && next && (
        <p>
          <Link to={home}>
            Armar mi plan de estudio<span className="visually-hidden"> de {title}</span>
          </Link>
        </p>
      )}
      {!brief && <Expiry enrollment={course.enrollment} />}
      <div className="row">
        {next && (
          <Link className="btn btn-primary" to={next.to}>
            {progress.completed === 0 ? 'Empezar' : 'Continuar'}
            <span className="visually-hidden"> {title}</span>
          </Link>
        )}
        {(!brief || !next) && (
          <Link className="btn" to={home}>
            Ver el curso<span className="visually-hidden"> {title}</span>
          </Link>
        )}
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
        <h2>{code}</h2>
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
        <h2>{code}</h2>
      </div>
      <p className="muted">Vencieron el {formatDate(until)}</p>
      <div className="row">
        <Link className="btn" to={`/certificaciones/${id}`}>
          Renovar<span className="visually-hidden"> {code}</span>
        </Link>
      </div>
    </article>
  )
}
