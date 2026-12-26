import { Link, useParams, useSearchParams } from 'react-router-dom'
import PagePanel from '../components/PagePanel'
import Emblem from '../components/Emblem'
import { getCertification } from '../certifications'
import { useAccess } from './access'
import styles from './courses.module.css'
import { ResourceList } from './Resources'
import CourseContents from './CourseContents'
import { lessonTitle } from './courseItems'
import { formatDate } from './format'
import { outlineOf } from './outlines'
import PracticeLinks from './PracticeLinks'
import type { CampusCourseResponse, DashboardResponse } from './types'
import { AccountBar, ErrorNotice, Pending, RequireSession } from './ui'
import { useApi } from './useApi'

export function Campus() {
  return (
    <RequireSession title="Mis cursos">
      <CampusHome />
    </RequireSession>
  )
}

function CampusHome() {
  const access = useAccess()
  const practice = access.status === 'ready' ? access.practice : []
  const until = access.status === 'ready' ? access.practiceUntil : {}
  const ended = Object.keys(until).filter((id) => !practice.includes(id))
  const state = useApi<DashboardResponse>('/api/campus/dashboard')
  return (
    <div className="stack">
      <AccountBar />
      <h1>Mis cursos</h1>
      {state.status === 'loading' && <p role="status">Cargando tus cursos…</p>}
      {state.status === 'error' && <ErrorNotice error={state.error} onRetry={state.retry} />}
      {state.status === 'ready' && state.data.courses.length === 0 && practice.length === 0 && ended.length === 0 && (
        <>
          <p>Todavía no tienes compras. Si acabas de pagar, espera unos minutos y actualiza esta página.</p>
          <Link className="btn btn-primary" to="/cursos">
            Ver cursos disponibles
          </Link>
        </>
      )}
      {state.status === 'ready' && state.data.courses.length > 0 && (
        <div className={`grid ${styles.owned}`}>
          {state.data.courses.map((c) => (
            <article key={c.courseId} className={`card ${styles.cardTop}`}>
              <div className={styles.identity}>
                <Emblem id={c.courseId} />
                <h2>{c.title}</h2>
              </div>
              <Progress progress={c.progress} />
              <Expiry enrollment={c.enrollment} />
              <div className="row">
                <Link className="btn btn-primary" to={`/campus/${c.courseId}`}>
                  Entrar<span className="visually-hidden"> a {c.title}</span>
                </Link>
                {c.certificateId && (
                  <Link className="btn" to={`/certificado/${c.certificateId}`}>
                    Ver certificado<span className="visually-hidden"> de {c.title}</span>
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      {practice.length + ended.length > 0 && (
        <section aria-labelledby="mis-pruebas">
          <h2 id="mis-pruebas">Mis pruebas de práctica</h2>
          <div className={`grid ${styles.owned}`}>
            {[...practice, ...ended].map((id) => (
              <article key={id} className={`card ${styles.cardTop}`}>
                <div className={styles.identity}>
                  <Emblem id={id} />
                  <h3>{getCertification(id)?.code ?? id}</h3>
                </div>
                {until[id] && (
                  <p className="muted">
                    {ended.includes(id) ? 'Vencieron el' : 'Disponibles hasta el'} {formatDate(until[id])}
                  </p>
                )}
                {ended.includes(id) ? (
                  <div className="row">
                    <Link className="btn" to={`/certificaciones/${id}`}>
                      Volver a comprar<span className="visually-hidden"> {getCertification(id)?.code}</span>
                    </Link>
                  </div>
                ) : (
                  <div className="row">
                    <Link className="btn btn-primary" to={`/practica?cert=${id}`}>
                      Practicar<span className="visually-hidden"> {getCertification(id)?.code}</span>
                    </Link>
                    <Link className="btn" to={`/panel/${id}`}>
                      Ver panel<span className="visually-hidden"> de {getCertification(id)?.code}</span>
                    </Link>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function Progress({ progress }: { progress: { total: number; completed: number } }) {
  const label = `${progress.completed} de ${progress.total} completadas`
  return (
    <div>
      <progress className={styles.bar} max={Math.max(progress.total, 1)} value={progress.completed} aria-label={label} />
      <p className="muted">{label}</p>
    </div>
  )
}

function Expiry({ enrollment }: { enrollment: { expiresAt: string | null } }) {
  return <p className="muted">{enrollment.expiresAt ? `Acceso hasta el ${formatDate(enrollment.expiresAt)}` : 'Disponible para siempre'}</p>
}

export function CampusCurso() {
  const { courseId = '' } = useParams()
  return (
    <RequireSession title="Mi curso">
      <CourseHome key={courseId} courseId={courseId} />
    </RequireSession>
  )
}

function CourseHome({ courseId }: { courseId: string }) {
  const [params] = useSearchParams()
  const state = useApi<CampusCourseResponse>(`/api/campus/courses/${encodeURIComponent(courseId)}`)
  if (state.status !== 'ready') return <Pending state={state} courseId={courseId} label="Cargando el curso…" />

  const { course, enrollment, progress, resources } = state.data
  const done = new Set(progress.completedIds)
  const lessons = course.modules.flatMap((m) => m.lessons)
  const last = lessons.find((l) => l.lessonId === progress.lastLessonId && !done.has(l.lessonId))
  const next = last ?? lessons.find((l) => !done.has(l.lessonId))
  const general = resources.filter((r) => !r.lessonIds?.length)
  const outline = outlineOf(course.courseId)

  return (
    <div className="stack">
      <AccountBar />
      {params.get('compra') === 'ok' && (
        <p role="status" className="notice notice-ok">
          Tu compra quedó confirmada. Ya puedes empezar el curso.
        </p>
      )}
      <PagePanel title={course.title}>
        <Progress progress={progress} />
        <Expiry enrollment={enrollment} />
        {next && (
          <Link className="btn btn-primary" to={`/campus/${courseId}/leccion/${next.lessonId}`}>
            {progress.completed === 0 && !last ? 'Empezar' : 'Continuar'}: {lessonTitle(next.title)}
          </Link>
        )}
      </PagePanel>

      <CourseContents courseId={courseId} data={state.data} openAt={next?.lessonId} />

      {general.length > 0 && (
        <section aria-labelledby="material">
          <h2 id="material">Material de apoyo</h2>
          <ResourceList courseId={courseId} resources={general} />
        </section>
      )}
      {outline && <PracticeLinks outline={outline} />}
      {course.contentNotice && <p className={`muted ${styles.small}`}>{course.contentNotice}</p>}
    </div>
  )
}
