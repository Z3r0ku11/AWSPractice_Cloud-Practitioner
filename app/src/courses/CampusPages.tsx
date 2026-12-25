import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import PagePanel from '../components/PagePanel'
import Emblem from '../components/Emblem'
import { getCertification } from '../certifications'
import { useAccess } from './access'
import styles from './courses.module.css'
import { formatDate } from './format'
import { request, requestBlob } from './http'
import Markdown from './Markdown'
import { outlineOf } from './outlines'
import PracticeLinks from './PracticeLinks'
import type { ActivityResponse, CampusCourseResponse, DashboardResponse, LessonResponse } from './types'
import { AccountBar, CourseGate, ErrorNotice, RequireSession } from './ui'
import { useApi, type ApiState } from './useApi'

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
  const state = useApi<DashboardResponse>('/api/campus/dashboard')
  return (
    <div className="stack">
      <AccountBar />
      <h1>Mis cursos</h1>
      {state.status === 'loading' && <p role="status">Cargando tus cursos…</p>}
      {state.status === 'error' && <ErrorNotice error={state.error} onRetry={state.retry} />}
      {state.status === 'ready' && state.data.courses.length === 0 && practice.length === 0 && (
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
      {practice.length > 0 && (
        <section aria-labelledby="mis-pruebas">
          <h2 id="mis-pruebas">Mis pruebas de práctica</h2>
          <div className={`grid ${styles.owned}`}>
            {practice.map((id) => (
              <article key={id} className={`card ${styles.cardTop}`}>
                <div className={styles.identity}>
                  <Emblem id={id} />
                  <h3>{getCertification(id)?.code ?? id}</h3>
                </div>
                <div className="row">
                  <Link className="btn btn-primary" to={`/practica?cert=${id}`}>
                    Practicar<span className="visually-hidden"> {getCertification(id)?.code}</span>
                  </Link>
                  <Link className="btn" to={`/panel/${id}`}>
                    Ver panel<span className="visually-hidden"> de {getCertification(id)?.code}</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function Progress({ progress }: { progress: { total: number; completed: number } }) {
  const label = `${progress.completed} de ${progress.total} lecciones completadas`
  return (
    <div>
      <progress className={styles.bar} max={Math.max(progress.total, 1)} value={progress.completed} aria-label={label} />
      <p className="muted">{label}</p>
    </div>
  )
}

function Expiry({ enrollment }: { enrollment: { expiresAt: string | null } }) {
  return <p className="muted">{enrollment.expiresAt ? `Acceso hasta el ${formatDate(enrollment.expiresAt)}` : 'Acceso permanente'}</p>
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

  const { course, enrollment, progress, assessments, resources } = state.data
  const done = new Set(progress.completedIds)
  const lessons = course.modules.flatMap((m) => m.lessons)
  const next = lessons.find((l) => !done.has(l.lessonId))
  const finals = assessments.filter((a) => a.kind === 'final')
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
            {progress.completed === 0 ? 'Empezar' : 'Continuar'}: {next.title}
          </Link>
        )}
      </PagePanel>

      <section aria-labelledby="modulos" className="stack">
        <h2 id="modulos">Módulos</h2>
        {course.modules.map((m) => {
          const completed = m.lessons.filter((l) => done.has(l.lessonId)).length
          const quiz = assessments.find((a) => a.assessmentId === m.practiceAssessmentId)
          return (
            <details
              key={m.moduleId}
              className={`card ${styles.module}`}
              open={next ? m.lessons.includes(next) : false}
            >
              <summary>
                {m.title}{' '}
                <span className="muted">
                  ({completed} de {m.lessons.length})
                </span>
              </summary>
              <div className={styles.moduleBody}>
                <ul className={styles.lessons}>
                  {m.lessons.map((l) => (
                    <li key={l.lessonId}>
                      <Link to={`/campus/${courseId}/leccion/${l.lessonId}`}>{l.title}</Link>
                      {done.has(l.lessonId) ? (
                        <span className="badge badge-ok">Completada</span>
                      ) : (
                        <span className="muted">{l.estimatedMinutes} min</span>
                      )}
                    </li>
                  ))}
                  {quiz && (
                    <li>
                      <Link to={`/campus/${courseId}/evaluacion/${quiz.assessmentId}`}>{quiz.title}</Link>
                      <span className="muted">{quiz.questionCount} preguntas</span>
                    </li>
                  )}
                </ul>
              </div>
            </details>
          )
        })}
      </section>

      {finals.length > 0 && (
        <section aria-labelledby="simulacro-final">
          <h2 id="simulacro-final">Simulacro final</h2>
          {finals.map((a) => (
            <Link key={a.assessmentId} className="btn" to={`/campus/${courseId}/evaluacion/${a.assessmentId}`}>
              {a.title}
            </Link>
          ))}
        </section>
      )}

      {resources.length > 0 && <Resources courseId={courseId} resources={resources} />}
      {outline && <PracticeLinks outline={outline} />}
      {course.contentNotice && <p className={`muted ${styles.small}`}>{course.contentNotice}</p>}
    </div>
  )
}

function Resources({ courseId, resources }: { courseId: string; resources: CampusCourseResponse['resources'] }) {
  const [error, setError] = useState<string | null>(null)
  const download = async (id: string, title: string, format: string) => {
    setError(null)
    try {
      const blob = await requestBlob(`/api/campus/courses/${encodeURIComponent(courseId)}/resources/${encodeURIComponent(id)}`)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${title}.${format.toLowerCase()}`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo descargar el material.')
    }
  }
  return (
    <section aria-labelledby="material">
      <h2 id="material">Material de apoyo</h2>
      <ul>
        {resources.map((r) => (
          <li key={r.resourceId}>
            <button type="button" className="btn" onClick={() => download(r.resourceId, r.title, r.format)}>
              Descargar {r.title} ({r.format})
            </button>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="notice notice-bad">
          {error}
        </p>
      )}
    </section>
  )
}

function Pending({ state, courseId, label }: { state: ApiState<unknown> & { retry: () => void }; courseId: string; label: string }) {
  return (
    <div className="stack">
      <AccountBar />
      {state.status === 'error' ? (
        <CourseGate courseId={courseId} error={state.error} onRetry={state.retry} />
      ) : (
        <p role="status">{label}</p>
      )}
    </div>
  )
}

export function CampusLeccion() {
  const { courseId = '', lessonId = '' } = useParams()
  return (
    <RequireSession title="Lección">
      <LessonPage key={`${courseId}/${lessonId}`} courseId={courseId} lessonId={lessonId} />
    </RequireSession>
  )
}

function LessonPage({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const base = `/api/campus/courses/${encodeURIComponent(courseId)}`
  const course = useApi<CampusCourseResponse>(base)
  const lesson = useApi<LessonResponse>(`${base}/lessons/${encodeURIComponent(lessonId)}`)
  if (lesson.status !== 'ready') return <Pending state={lesson} courseId={courseId} label="Cargando la lección…" />

  const ordered = course.status === 'ready' ? course.data.course.modules.flatMap((m) => m.lessons) : []
  const index = ordered.findIndex((l) => l.lessonId === lessonId)
  const previous = index > 0 ? ordered[index - 1] : undefined
  const next = index >= 0 ? ordered[index + 1] : undefined
  const alreadyDone = course.status === 'ready' && course.data.progress.completedIds.includes(lessonId)

  return (
    <article className="stack narrow">
      <p>
        <Link to={`/campus/${courseId}`}>Volver al curso</Link>
      </p>
      <p className="muted">{lesson.data.module.title}</p>
      <h1>{lesson.data.lesson.title}</h1>
      <Markdown text={lesson.data.lesson.body} />
      <LessonActivity path={`${base}/lessons/${encodeURIComponent(lessonId)}/activity`} alreadyDone={alreadyDone} />
      <nav className="row" aria-label="Lecciones">
        {previous && (
          <Link className="btn" to={`/campus/${courseId}/leccion/${previous.lessonId}`}>
            Anterior<span className="visually-hidden">: {previous.title}</span>
          </Link>
        )}
        {next && (
          <Link className="btn btn-primary" to={`/campus/${courseId}/leccion/${next.lessonId}`}>
            Siguiente: {next.title}
          </Link>
        )}
      </nav>
    </article>
  )
}

const REPORT_EVERY_MS = 20_000

/**
 * Reports reading time while the tab is visible, and whether the end of the lesson was reached. The API decides
 * when the lesson is completed. `secondsSpent` is the time since the previous report.
 */
function LessonActivity({ path, alreadyDone }: { path: string; alreadyDone: boolean }) {
  const end = useRef<HTMLDivElement>(null)
  const [reported, setReported] = useState(false)
  const [failed, setFailed] = useState(false)
  const completed = alreadyDone || reported

  useEffect(() => {
    if (completed) return
    let pendingMs = 0
    let visibleSince = document.hidden ? null : performance.now()
    let reachedEnd = false
    let sending = false
    let active = true

    const collect = () => {
      const now = performance.now()
      if (visibleSince !== null) pendingMs += now - visibleSince
      visibleSince = document.hidden ? null : now
    }
    const report = async () => {
      collect()
      const secondsSpent = Math.min(3600, Math.floor(pendingMs / 1000)) // the API accepts up to one hour per report
      if (sending || secondsSpent < 1) return
      sending = true
      pendingMs -= secondsSpent * 1000
      try {
        const result = await request<ActivityResponse>(path, { method: 'POST', body: { secondsSpent, reachedEnd } })
        if (active) {
          setFailed(false)
          if (result.completed) setReported(true)
        }
      } catch {
        pendingMs += secondsSpent * 1000
        if (active) setFailed(true)
      } finally {
        sending = false
      }
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        reachedEnd = true
        void report()
      }
    })
    if (end.current) observer.observe(end.current)
    const timer = window.setInterval(() => void report(), REPORT_EVERY_MS)
    const onVisibility = () => void (document.hidden ? report() : collect())
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      active = false
      observer.disconnect()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      void report()
    }
  }, [path, completed])

  return (
    <div ref={end}>
      <p role="status" className={completed ? 'notice notice-ok' : 'muted'}>
        {completed
          ? 'Lección completada.'
          : 'La lección se marca como completada al llegar al final y cumplir el tiempo mínimo de lectura.'}
      </p>
      {failed && !completed && (
        <p role="alert" className="notice notice-bad">
          No se pudo guardar tu avance. Lo intentaremos de nuevo mientras sigas en esta página.
        </p>
      )}
    </div>
  )
}

