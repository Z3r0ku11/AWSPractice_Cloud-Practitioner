import { Link, useParams, useSearchParams } from 'react-router-dom'
import PagePanel from '../components/PagePanel'
import styles from './courses.module.css'
import { ResourceList } from './Resources'
import CourseContents from './CourseContents'
import { lessonTitle } from './courseItems'
import { formatDate } from './format'
import { outlineOf } from './outlines'
import PracticeLinks from './PracticeLinks'
import type { CampusCourseResponse } from './types'
import { AccountBar, Pending, RequireSession } from './ui'
import { useApi } from './useApi'

export function Progress({ progress }: { progress: { total: number; completed: number } }) {
  const label = `${progress.completed} de ${progress.total} completadas`
  return (
    <div>
      <progress className={styles.bar} max={Math.max(progress.total, 1)} value={progress.completed} aria-label={label} />
      <p className="muted">{label}</p>
    </div>
  )
}

export function Expiry({ enrollment }: { enrollment: { expiresAt: string | null } }) {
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
          Tu inscripción quedó confirmada. Ya puedes empezar el curso.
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
