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

/** Quizzes that close the course instead of a module. */
export const courseQuizzes = ({ course, assessments }: Pick<CampusCourseResponse, 'course' | 'assessments'>) =>
  assessments.filter((a) => a.kind !== 'final' && !course.modules.some((m) => m.practiceAssessmentId === a.assessmentId))

export const moduleMinutes = (m: CourseModule) => m.lessons.reduce((n, l) => n + l.estimatedMinutes, 0)

export function assessmentMeta(a: AssessmentConfig): string {
  const minutes = a.timeLimitSeconds === null ? '' : ` · ${Math.round(a.timeLimitSeconds / 60)} min`
  return `${a.questionCount} preguntas${minutes}`
}

/** Quizzes and mock exams of the course with an approved attempt. */
export const passedIds = (grades: GradesResponse | null, courseId: string): ReadonlySet<string> =>
  new Set(grades?.grades.filter((g) => g.passed && g.courseId === courseId).map((g) => g.assessmentId))
