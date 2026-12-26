import type { AssessmentConfig, CampusCourseResponse, CourseModule, GradesResponse, Lesson } from './types'

export type ItemKind = 'reading' | 'workshop' | 'quiz' | 'exam' | 'case' | 'exercise' | 'practice' | 'review'

/** The source numbers its lessons ("1.2b Conversar…", "Clase 5: Creación…"). The person sees one running number instead. */
export const lessonTitle = (title: string) => title.replace(/^(\d+\.\d+[a-z]?\.?|clase \d+[.:])\s+/i, '')

export const lessonKind = (lesson: Pick<Lesson, 'kind' | 'title'>): ItemKind =>
  lesson.kind === 'workshop' || /^(taller|actividad)\b/i.test(lessonTitle(lesson.title)) ? 'workshop' : 'reading'

/** Running number of each class through the whole course. Workshops are not classes and have none. */
export function lessonNumbers(modules: readonly CourseModule[]): Map<string, number> {
  const classes = modules.flatMap((m) => m.lessons).filter((l) => lessonKind(l) === 'reading')
  return new Map(classes.map((l, i) => [l.lessonId, i + 1]))
}

type Content = Pick<CampusCourseResponse, 'course' | 'assessments'>

export const moduleQuizzes = (m: CourseModule, assessments: readonly AssessmentConfig[]) =>
  (m.practiceAssessmentIds ?? [m.practiceAssessmentId]).flatMap((id) => assessments.filter((a) => a.assessmentId === id))

/** Quizzes that the study plan leaves for the end of the course. Without a plan, every quiz follows its module. */
export function quizzesAfterPlan({ course, assessments }: Content): AssessmentConfig[] {
  if (!course.studyPlan) return []
  const blocks = course.studyPlan.calendar.flatMap((w) => w.sessions).flatMap((s) => [s, ...(s.blocks ?? [])])
  return assessments.filter((a) => a.kind !== 'final' && !blocks.some((b) => b.assessmentId === a.assessmentId))
}

export const moduleMinutes = (m: CourseModule) => m.lessons.reduce((n, l) => n + l.estimatedMinutes, 0)

export function assessmentMeta(a: AssessmentConfig): string {
  const minutes = a.timeLimitSeconds === null ? '' : ` · ${Math.round(a.timeLimitSeconds / 60)} min`
  return `${a.questionCount} preguntas${minutes}`
}

/** Quizzes and mock exams of the course with an approved attempt. */
export const passedIds = (grades: GradesResponse | null, courseId: string): ReadonlySet<string> =>
  new Set(grades?.grades.filter((g) => g.passed && g.courseId === courseId).map((g) => g.assessmentId))
