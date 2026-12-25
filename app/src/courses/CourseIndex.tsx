import { Link } from 'react-router-dom'
import styles from './CourseIndex.module.css'
import { assessmentMeta, lessonKind, lessonNumbers, lessonTitle, moduleMinutes, type ItemKind } from './courseItems'
import { minutesText } from './outlines'
import { LessonResources } from './Resources'
import type { AssessmentConfig, CampusCourseResponse, CourseResource, GradesResponse } from './types'
import { useApi } from './useApi'

const KINDS: Record<ItemKind, { label: string; path: string }> = {
  reading: { label: 'Lectura', path: 'M5 2.5h7l4 4v11H5ZM12 2.5v4h4M8 10h5M8 13.5h5' },
  workshop: { label: 'Taller', path: 'm3 17 1-4L14 3l3 3L7 16ZM12 5l3 3' },
  quiz: { label: 'Cuestionario', path: 'm3 5 1.5 1.5L7 4M3 14l1.5 1.5L7 13M10 5.5h7M10 14.5h7' },
  exam: { label: 'Simulacro', path: 'M10 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM10 7.5V11l2.5 1.5M8 2h4' },
}

interface Props {
  courseId: string
  data: CampusCourseResponse
  /** Completed since the course was loaded. */
  alsoDone?: ReadonlySet<string>
  /** The class on screen. */
  current?: string
  /** The class to continue with; its module starts open. */
  openAt?: string
}

/**
 * Contents of the course: every class with one running number, inside modules that open and close. The boxes show
 * what the API has recorded as completed, so they cannot be ticked by hand.
 */
export default function CourseIndex({ courseId, data, alsoDone, current, openAt = current }: Props) {
  const grades = useApi<GradesResponse>('/api/me/grades')
  const passed = new Set(grades.status === 'ready' ? grades.data.grades.filter((g) => g.passed && g.courseId === courseId).map((g) => g.assessmentId) : [])
  const { modules } = data.course
  const numbers = lessonNumbers(modules)
  const isDone = (id: string) => data.progress.completedIds.includes(id) || (alsoDone?.has(id) ?? false)
  const resourcesOf = (id: string) => data.resources.filter((r) => r.lessonIds?.includes(id))
  const finals = data.assessments.filter((a) => a.kind === 'final')

  const assessment = (a: AssessmentConfig, kind: ItemKind) => (
    <Item
      key={a.assessmentId}
      to={`/campus/${courseId}/evaluacion/${a.assessmentId}`}
      title={a.title}
      kind={kind}
      meta={assessmentMeta(a)}
      done={passed.has(a.assessmentId)}
    />
  )

  return (
    <div className={styles.index}>
      {modules.map((m) => {
        const completed = m.lessons.filter((l) => isDone(l.lessonId)).length
        const quiz = data.assessments.find((a) => a.assessmentId === m.practiceAssessmentId)
        return (
          <details key={m.moduleId} className={styles.module} open={m.lessons.some((l) => l.lessonId === openAt)}>
            <summary>
              <span className={styles.name}>{m.title}</span>
              <span className={styles.meta}>
                {completed} de {m.lessons.length} · {minutesText(moduleMinutes(m))}
              </span>
              <span className={styles.track} aria-hidden="true">
                <span style={{ width: `${(100 * completed) / Math.max(m.lessons.length, 1)}%` }} />
              </span>
            </summary>
            <ul className={styles.items}>
              {m.lessons.map((l) => (
                <Item
                  key={l.lessonId}
                  to={`/campus/${courseId}/leccion/${l.lessonId}`}
                  number={numbers.get(l.lessonId)}
                  title={lessonTitle(l.title)}
                  kind={lessonKind(l)}
                  meta={`${l.estimatedMinutes} min`}
                  done={isDone(l.lessonId)}
                  current={l.lessonId === current}
                  courseId={courseId}
                  resources={resourcesOf(l.lessonId)}
                />
              ))}
              {quiz && assessment(quiz, 'quiz')}
            </ul>
          </details>
        )
      })}
      {finals.length > 0 && <ul className={`${styles.items} ${styles.finals}`}>{finals.map((a) => assessment(a, 'exam'))}</ul>}
    </div>
  )
}

interface ItemProps {
  to: string
  number?: number
  title: string
  kind: ItemKind
  meta: string
  done: boolean
  current?: boolean
  courseId?: string
  resources?: readonly CourseResource[]
}

function Item({ to, number, title, kind, meta, done, current = false, courseId = '', resources = [] }: ItemProps) {
  return (
    <li className={current ? styles.current : undefined}>
      <span role="img" aria-label={done ? 'Completada' : 'Pendiente'} className={done ? styles.checked : styles.box}>
        {done && (
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="m4.5 10.5 3.5 3.5 7.5-8" />
          </svg>
        )}
      </span>
      <div className={styles.text}>
        <Link to={to} aria-current={current ? 'page' : undefined}>
          {number !== undefined && `${number}. `}
          {title}
        </Link>
        <p className={styles.kind}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d={KINDS[kind].path} />
          </svg>
          <span className={kind === 'reading' ? 'visually-hidden' : undefined}>{KINDS[kind].label} · </span>
          {meta}
        </p>
      </div>
      {resources.length > 0 && <LessonResources courseId={courseId} lessonTitle={title} resources={resources} />}
    </li>
  )
}
