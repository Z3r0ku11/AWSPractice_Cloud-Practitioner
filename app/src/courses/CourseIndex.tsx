import { assessmentMeta, courseQuizzes, lessonKind, lessonNumbers, lessonTitle, moduleMinutes, passedIds } from './courseItems'
import styles from './CourseIndex.module.css'
import { Group, Item } from './IndexParts'
import type { AssessmentConfig, CampusCourseResponse, GradesResponse, Lesson } from './types'
import { useApi } from './useApi'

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
  const passed = passedIds(grades.status === 'ready' ? grades.data : null, courseId)
  const { modules } = data.course
  const numbers = lessonNumbers(modules)
  const isDone = (id: string) => data.progress.completedIds.includes(id) || (alsoDone?.has(id) ?? false)
  const resourcesOf = (id: string) => data.resources.filter((r) => r.lessonIds?.includes(id))
  const closing = [...courseQuizzes(data), ...data.assessments.filter((a) => a.kind === 'final')]

  const lesson = (l: Lesson) => (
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
  )
  const assessment = (a: AssessmentConfig) => (
    <Item
      key={a.assessmentId}
      to={`/campus/${courseId}/evaluacion/${a.assessmentId}`}
      title={a.title}
      kind={a.kind === 'final' ? 'exam' : 'quiz'}
      meta={assessmentMeta(a)}
      done={passed.has(a.assessmentId)}
    />
  )

  return (
    <div className={styles.index}>
      {modules.map((m) => {
        const quiz = data.assessments.find((a) => a.assessmentId === m.practiceAssessmentId)
        return (
          <Group
            key={m.moduleId}
            title={m.title}
            completed={m.lessons.filter((l) => isDone(l.lessonId)).length}
            total={m.lessons.length}
            minutes={moduleMinutes(m)}
            open={m.lessons.some((l) => l.lessonId === openAt)}
          >
            {m.lessons.map(lesson)}
            {quiz && assessment(quiz)}
          </Group>
        )
      })}
      {closing.length > 0 && <ul className={`${styles.items} ${styles.finals}`}>{closing.map(assessment)}</ul>}
    </div>
  )
}
