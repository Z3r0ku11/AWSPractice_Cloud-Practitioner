import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import PagePanel from '../components/PagePanel'
import Emblem from '../components/Emblem'
import { getCertification } from '../certifications'
import { useAccess } from './access'
import styles from './courses.module.css'
import { formatDate } from './format'
import { requestBlob } from './http'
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
  const label = `${progress.completed} de ${progress.total} clases completadas`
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
  const last = lessons.find((l) => l.lessonId === progress.lastLessonId && !done.has(l.lessonId))
  const next = last ?? lessons.find((l) => !done.has(l.lessonId))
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
            {progress.completed === 0 && !last ? 'Empezar' : 'Continuar'}: {next.title}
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
