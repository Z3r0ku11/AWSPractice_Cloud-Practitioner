import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import CourseIndex from './CourseIndex'
import { lessonNumbers, lessonTitle, moduleQuizzes } from './courseItems'
import { savePlace } from './lessonPlace'
import styles from './LessonPage.module.css'
import { nextBlock } from './planBlocks'
import { LessonResources } from './Resources'
import StepReader from './StepReader'
import type { CampusCourseResponse, LessonResponse } from './types'
import { Pending, RequireSession } from './ui'
import { useApi } from './useApi'
import { useLessonActivity } from './useLessonActivity'

const WIDE = '(min-width: 64rem)'
const watchWide = (notify: () => void) => {
  const query = window.matchMedia?.(WIDE)
  query?.addEventListener('change', notify)
  return () => query?.removeEventListener('change', notify)
}
const isWide = () => window.matchMedia?.(WIDE).matches ?? false

export function CampusLeccion() {
  const { courseId = '' } = useParams()
  return (
    <RequireSession title="Clase">
      <Classroom key={courseId} courseId={courseId} />
    </RequireSession>
  )
}

/** The class with the contents of the course: beside it on a wide screen, folded above it on a phone. */
function Classroom({ courseId }: { courseId: string }) {
  const { lessonId = '' } = useParams()
  const course = useApi<CampusCourseResponse>(`/api/campus/courses/${encodeURIComponent(courseId)}`)
  const data = course.status === 'ready' ? course.data : null
  const wide = useSyncExternalStore(watchWide, isWide)
  // The list ticks at once, without asking for the whole course again.
  const [finished, setFinished] = useState<ReadonlySet<string>>(new Set())
  const markFinished = useCallback((id: string) => setFinished((s) => (s.has(id) ? s : new Set(s).add(id))), [])

  const index = data && <CourseIndex key={lessonId} courseId={courseId} data={data} alsoDone={finished} current={lessonId} />
  return (
    <div className={data && wide ? styles.classroom : 'narrow'}>
      {data && !wide && (
        <details key={`contents-${lessonId}`} className={styles.fold}>
          <summary>Contenido del curso</summary>
          {index}
        </details>
      )}
      <LessonPage
        key={lessonId}
        courseId={courseId}
        lessonId={lessonId}
        data={data}
        alreadyDone={finished.has(lessonId) || (data?.progress.completedIds.includes(lessonId) ?? false)}
        onFinished={markFinished}
      />
      {data && wide && <SideIndex lessonId={lessonId}>{index}</SideIndex>}
    </div>
  )
}

function SideIndex({ lessonId, children }: { lessonId: string; children: ReactNode }) {
  const side = useRef<HTMLElement>(null)
  // Keeps the class on screen in sight, moving only the list.
  useEffect(() => {
    const item = side.current?.querySelector('[aria-current="page"]')
    if (!side.current || !item) return
    const topOf = (e: Element) => e.getBoundingClientRect().top - side.current!.getBoundingClientRect().top
    const target = topOf(item) - side.current.clientHeight / 3
    // Stops where a row starts, so that nothing shows half cut under the heading.
    const heading = side.current.querySelector('h2')?.getBoundingClientRect().height ?? 0
    const starts = [...side.current.querySelectorAll('summary, li')].filter((e) => e.clientHeight > 0).map((e) => topOf(e) - heading)
    side.current.scrollTop += Math.max(...starts.filter((y) => y <= target), -side.current.scrollTop)
  }, [lessonId])
  return (
    <aside ref={side} className={styles.side} aria-labelledby="contenido">
      <h2 id="contenido">Contenido del curso</h2>
      {children}
    </aside>
  )
}

interface LessonProps {
  courseId: string
  lessonId: string
  data: CampusCourseResponse | null
  alreadyDone: boolean
  onFinished: (lessonId: string) => void
}

function LessonPage({ courseId, lessonId, data, alreadyDone, onFinished }: LessonProps) {
  const path = `/api/campus/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}`
  const lesson = useApi<LessonResponse>(path)
  // A finished lesson opens from the start next time.
  const finish = useCallback(() => {
    savePlace(courseId, lessonId, 0, 0)
    onFinished(lessonId)
  }, [courseId, lessonId, onFinished])
  if (lesson.status !== 'ready') return <Pending state={lesson} courseId={courseId} label="Cargando la clase…" />

  const numbers = lessonNumbers(data?.course.modules ?? [])
  const number = numbers.get(lessonId)
  const title = lessonTitle(lesson.data.lesson.title)
  const resources = data?.resources.filter((r) => r.lessonIds?.includes(lessonId)) ?? []

  return (
    <article className="stack">
      <p className={styles.top}>
        <Link to={`/campus/${courseId}`}>Volver al curso</Link>
        {number !== undefined && (
          <span className="muted">
            Clase {number} de {numbers.size}
          </span>
        )}
      </p>
      <header>
        <p className="muted">
          {lesson.data.module.title} · {lesson.data.lesson.estimatedMinutes} min
        </p>
        <h1 className={styles.title}>{title}</h1>
      </header>
      {resources.length > 0 && <LessonResources courseId={courseId} lessonTitle={title} resources={resources} />}
      <StepReader courseId={courseId} id={lessonId} body={lesson.data.lesson.body} audio={lesson.data.audio}>
        {(isLast) => (
          <End
            path={`${path}/activity`}
            alreadyDone={alreadyDone}
            shown={isLast}
            next={nextOf(data, courseId, lessonId)}
            onFinished={finish}
          />
        )}
      </StepReader>
    </article>
  )
}

interface Next {
  to: string
  kind: string
  title: string
}

/** With a study plan, its next block. Without one, the next lesson, or the quiz after the last one of a module. */
function nextOf(data: CampusCourseResponse | null, courseId: string, lessonId: string): Next {
  const back: Next = { to: `/campus/${courseId}`, kind: 'Sigue en', title: 'tu curso' }
  if (!data) return back
  if (data.course.studyPlan) {
    const next = nextBlock(data, courseId, `/campus/${courseId}/leccion/${lessonId}`)
    return next ? { ...next, kind: 'Sigue con' } : back
  }
  const module = data.course.modules.find((m) => m.lessons.some((l) => l.lessonId === lessonId))
  const quiz = module && moduleQuizzes(module, data.assessments)[0]
  if (quiz && module?.lessons.at(-1)?.lessonId === lessonId) {
    return { to: `/campus/${courseId}/evaluacion/${quiz.assessmentId}`, kind: 'Comprueba lo aprendido', title: quiz.title }
  }
  const ordered = data.course.modules.flatMap((m) => m.lessons)
  const next = ordered[ordered.findIndex((l) => l.lessonId === lessonId) + 1]
  return next ? { to: `/campus/${courseId}/leccion/${next.lessonId}`, kind: 'Siguiente clase', title: lessonTitle(next.title) } : back
}

interface EndProps {
  path: string
  alreadyDone: boolean
  shown: boolean
  next: Next
  onFinished: () => void
}

/** Always mounted, because it counts the reading time of every step; visible on the last one. */
function End({ path, alreadyDone, shown, next, onFinished }: EndProps) {
  const end = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(false)
  const { completed, failed, missingSeconds } = useLessonActivity(path, alreadyDone, seen)

  useEffect(() => {
    if (!shown || !end.current) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setSeen(true)
    })
    observer.observe(end.current)
    return () => observer.disconnect()
  }, [shown])

  useEffect(() => {
    if (shown && completed) onFinished()
  }, [shown, completed, onFinished])

  return (
    <>
      {failed && (
        <p role="alert" className="notice notice-bad">
          No se pudo guardar tu avance. Lo intentaremos de nuevo mientras sigas en esta página.
        </p>
      )}
      {shown && (
        <div ref={end} className={styles.end}>
          <p role="status" className={completed ? styles.completed : 'muted'}>
            {completed ? 'Clase completada.' : pendingText(missingSeconds)}
          </p>
          <Link className="btn btn-primary" to={next.to}>
            {next.kind}: {next.title}
          </Link>
        </div>
      )}
    </>
  )
}

function pendingText(missing: number | null): string {
  if (!missing) return 'Llegaste al final. La clase se marca como completada al cumplir su tiempo mínimo de lectura.'
  const left = missing < 60 ? 'menos de un minuto' : `unos ${Math.ceil(missing / 60)} minutos`
  return `Llegaste al final. Para marcarla como completada falta ${left} de lectura.`
}
