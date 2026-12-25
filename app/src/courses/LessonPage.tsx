import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import CourseIndex from './CourseIndex'
import { lessonNumbers, lessonTitle } from './courseItems'
import { readPlace, savePlace } from './lessonPlace'
import { lessonSteps } from './lessonSteps'
import styles from './LessonPage.module.css'
import Markdown from './Markdown'
import { LessonResources } from './Resources'
import type { CampusCourseResponse, Lesson, LessonResponse } from './types'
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
    const offset = item.getBoundingClientRect().top - side.current.getBoundingClientRect().top
    side.current.scrollTop += offset - side.current.clientHeight / 3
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
      <Steps
        courseId={courseId}
        lesson={lesson.data.lesson}
        activityPath={`${path}/activity`}
        alreadyDone={alreadyDone}
        next={nextOf(data, courseId, lessonId)}
        onFinished={onFinished}
      />
    </article>
  )
}

interface Next {
  to: string
  kind: string
  title: string
}

/** After the last lesson of a module comes its quiz; after the last one of the course, the course page. */
function nextOf(data: CampusCourseResponse | null, courseId: string, lessonId: string): Next {
  const back: Next = { to: `/campus/${courseId}`, kind: 'Sigue en', title: 'tu curso' }
  if (!data) return back
  const module = data.course.modules.find((m) => m.lessons.some((l) => l.lessonId === lessonId))
  const quiz = data.assessments.find((a) => a.assessmentId === module?.practiceAssessmentId)
  if (quiz && module?.lessons.at(-1)?.lessonId === lessonId) {
    return { to: `/campus/${courseId}/evaluacion/${quiz.assessmentId}`, kind: 'Comprueba lo aprendido', title: quiz.title }
  }
  const ordered = data.course.modules.flatMap((m) => m.lessons)
  const next = ordered[ordered.findIndex((l) => l.lessonId === lessonId) + 1]
  return next ? { to: `/campus/${courseId}/leccion/${next.lessonId}`, kind: 'Siguiente clase', title: lessonTitle(next.title) } : back
}

interface StepsProps {
  courseId: string
  lesson: Lesson
  activityPath: string
  alreadyDone: boolean
  next: Next
  onFinished: (lessonId: string) => void
}

function Steps({ courseId, lesson, activityPath, alreadyDone, next, onFinished }: StepsProps) {
  const steps = lessonSteps(lesson.body)
  const total = steps.length
  const [resumedAt] = useState(() => readPlace(courseId, lesson.lessonId, total))
  const [step, setStep] = useState(resumedAt)
  const [moved, setMoved] = useState(false)
  const isLast = step === total - 1
  const top = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLElement>(null)

  // The new step is read from its start, by eye and by screen reader.
  useEffect(() => {
    if (!moved) return
    top.current?.scrollIntoView({ block: 'start' })
    content.current?.focus({ preventScroll: true })
  }, [moved, step])

  const go = (to: number) => {
    setMoved(true)
    setStep(to)
    savePlace(courseId, lesson.lessonId, to, total)
  }

  // A finished lesson opens from the start next time.
  const finish = useCallback(() => {
    savePlace(courseId, lesson.lessonId, 0, total)
    onFinished(lesson.lessonId)
  }, [courseId, lesson.lessonId, total, onFinished])

  return (
    <>
      {total > 1 && (
        <div ref={top} className={styles.progress}>
          <div className={styles.track} aria-hidden="true">
            {steps.map((_, i) => (
              <span key={i} className={i <= step ? styles.done : undefined} />
            ))}
          </div>
          <p>
            Paso {step + 1} de {total}
            {!moved && resumedAt > 0 && <span className="muted">. Seguimos donde quedaste.</span>}
          </p>
        </div>
      )}
      <section ref={content} tabIndex={-1} aria-label={`Paso ${step + 1} de ${total}`} className={`card ${styles.step}`}>
        <Markdown text={steps[step]} />
      </section>
      {total > 1 && (
        <div className={styles.controls}>
          {step > 0 && (
            <button type="button" className="btn" onClick={() => go(step - 1)}>
              Atrás
            </button>
          )}
          {!isLast && (
            <button type="button" className={`btn btn-primary ${styles.forward}`} onClick={() => go(step + 1)}>
              Seguir
            </button>
          )}
        </div>
      )}
      <End
        path={activityPath}
        alreadyDone={alreadyDone}
        shown={isLast}
        next={next}
        onFinished={finish}
      />
    </>
  )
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
