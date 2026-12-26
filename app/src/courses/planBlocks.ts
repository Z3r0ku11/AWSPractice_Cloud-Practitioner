import { courseQuizzes, lessonTitle, passedIds } from './courseItems'
import { minutesText } from './outlines'
import type { AssessmentConfig, CampusCourseResponse, GradesResponse, PlanBlock, PlanSession } from './types'

export const sessionBlocks = ({ blocks, kind, title, minutes, lessonId, assessmentId }: PlanSession): PlanBlock[] =>
  blocks?.length ? blocks : [{ blockId: lessonId ?? assessmentId ?? title, kind, title, minutes, lessonId, assessmentId }]

/** Study time. Breaks are apart. */
export const minutesOf = (blocks: readonly PlanBlock[]) => blocks.reduce((n, b) => n + b.minutes, 0)

const assessmentBlock = (a: AssessmentConfig): PlanBlock => ({
  blockId: a.assessmentId,
  assessmentId: a.assessmentId,
  kind: a.kind === 'final' ? 'exam' : 'quiz',
  title: a.title,
  // Without a clock, a minute and a half for each question.
  minutes: a.timeLimitSeconds === null ? Math.ceil(a.questionCount * 1.5) : Math.ceil(a.timeLimitSeconds / 60),
})

/** "1 h 54 min, más 10 min de pausa" */
export function timeText(blocks: readonly PlanBlock[]): string {
  // The last break would come after the work of the day.
  const rest = blocks.slice(0, -1).reduce((n, b) => n + (b.breakAfter ?? 0), 0)
  return `${minutesText(minutesOf(blocks))}${rest > 0 ? `, más ${rest} min de pausa` : ''}`
}

/** Every block of the course, in order, with the number of its session. Without a study plan: the classes and quiz of each module, then the quizzes of the course and the mock exam. */
export function courseBlocks({ course, assessments }: Pick<CampusCourseResponse, 'course' | 'assessments'>): (PlanBlock & { session?: number })[] {
  if (course.studyPlan) {
    const sessions = course.studyPlan.calendar.flatMap((w) => w.sessions)
    return sessions.flatMap((s, session) => sessionBlocks(s).map((b) => ({ ...b, session })))
  }
  return [
    ...course.modules.flatMap((m) => [
      ...m.lessons.map(
        (l): PlanBlock => ({
          blockId: l.lessonId,
          lessonId: l.lessonId,
          kind: l.kind === 'workshop' ? 'workshop' : 'lesson',
          title: l.title,
          minutes: l.estimatedMinutes,
        }),
      ),
      ...assessments.filter((a) => a.assessmentId === m.practiceAssessmentId).map(assessmentBlock),
    ]),
    ...courseQuizzes({ course, assessments }).map(assessmentBlock),
    ...assessments.filter((a) => a.kind === 'final').map(assessmentBlock),
  ]
}

export interface BlockContext {
  courseId: string
  data: CampusCourseResponse
  grades: GradesResponse | null
  /** Question bank of this site for the course, if any. */
  certificationId?: string
  /** Null: the API does not save ticks. */
  ticks: ReadonlySet<string> | null
  onTick: (blockId: string, done: boolean) => void
}

const opensClass = ({ kind }: PlanBlock) => kind === 'lesson' || kind === 'workshop'

/** Where the block opens, if anywhere. */
export function linkOf(block: PlanBlock, courseId: string, certificationId?: string) {
  const { blockId, kind, lessonId, assessmentId, resourceId, questionIds, content } = block
  // An exercise also names its class, but it opens on its own page.
  if (lessonId && opensClass(block)) return `/campus/${courseId}/leccion/${lessonId}`
  if (assessmentId) return `/campus/${courseId}/evaluacion/${assessmentId}`
  if (content || resourceId || questionIds?.length) return `/campus/${courseId}/bloque/${blockId}`
  return kind === 'practice' && certificationId ? `/practica?cert=${certificationId}` : undefined
}

/** What follows the page at `path`, if it opens somewhere. A long workshop takes several blocks of the same page. */
export function nextBlock(data: CampusCourseResponse, courseId: string, path: string) {
  const blocks = courseBlocks(data)
  const i = blocks.findIndex((b) => linkOf(b, courseId) === path)
  const next = i < 0 ? undefined : blocks.slice(i).find((b) => linkOf(b, courseId) !== path)
  // The plan does not place the quizzes that close the course: they come before the mock exam.
  const [quiz] = data.course.studyPlan && next?.kind === 'exam' ? courseQuizzes(data) : []
  if (quiz) return { to: `/campus/${courseId}/evaluacion/${quiz.assessmentId}`, title: quiz.title }
  const to = next && linkOf(next, courseId)
  return next && to ? { to, title: lessonTitle(next.title) } : null
}

/** What the API says about the block, or null when only the person knows. */
export function recorded(block: PlanBlock, { courseId, data, grades }: BlockContext) {
  const { kind, lessonId, assessmentId } = block
  if (lessonId && opensClass(block)) return data.progress.completedIds.includes(lessonId)
  if (assessmentId && (kind === 'quiz' || kind === 'exam')) return passedIds(grades, courseId).has(assessmentId)
  return null
}

/** Null when nobody records it. */
export const blockDone = (b: PlanBlock, context: BlockContext) =>
  recorded(b, context) ?? context.ticks?.has(b.blockId) ?? null

/** Done and total, counting only what somebody records. */
export function tally(blocks: readonly PlanBlock[], context: BlockContext) {
  const states = blocks.map((b) => blockDone(b, context)).filter((d) => d !== null)
  const completed = states.filter(Boolean).length
  return { completed, total: states.length, finished: completed === states.length }
}
