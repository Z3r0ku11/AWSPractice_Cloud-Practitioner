import { passedIds } from './courseItems'
import type { AssessmentConfig, CampusCourseResponse, GradesResponse, PlanBlock, PlanSession } from './types'

export const sessionBlocks = ({ blocks, kind, title, minutes, lessonId, assessmentId }: PlanSession): PlanBlock[] =>
  blocks?.length ? blocks : [{ blockId: lessonId ?? assessmentId ?? title, kind, title, minutes, lessonId, assessmentId }]

export const minutesOf = (blocks: readonly PlanBlock[]) => blocks.reduce((n, b) => n + b.minutes, 0)

const assessmentBlock = (a: AssessmentConfig): PlanBlock => ({
  blockId: a.assessmentId,
  assessmentId: a.assessmentId,
  kind: a.kind === 'final' ? 'exam' : 'quiz',
  title: a.title,
  // Without a clock, a minute and a half for each question.
  minutes: a.timeLimitSeconds === null ? Math.ceil(a.questionCount * 1.5) : Math.ceil(a.timeLimitSeconds / 60),
})

/** Every block of the course, in order. Without a study plan: the classes and quiz of each module, then the mock exam. */
export function courseBlocks({ course, assessments }: Pick<CampusCourseResponse, 'course' | 'assessments'>): PlanBlock[] {
  if (course.studyPlan) return course.studyPlan.calendar.flatMap((w) => w.sessions).flatMap(sessionBlocks)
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

/** Where the block opens, if anywhere. */
export function linkOf({ kind, lessonId, assessmentId, domainId, taskId }: PlanBlock, { courseId, certificationId }: BlockContext) {
  if (lessonId) return `/campus/${courseId}/leccion/${lessonId}`
  if (assessmentId) return `/campus/${courseId}/evaluacion/${assessmentId}`
  if (kind !== 'practice' || !certificationId) return undefined
  const query = new URLSearchParams({ cert: certificationId })
  if (domainId) query.set('domain', domainId)
  if (taskId) query.set('task', taskId)
  return `/practica?${query}`
}

/** What the API says about the block, or null when only the person knows. */
export function recorded({ kind, lessonId, assessmentId }: PlanBlock, { courseId, data, grades }: BlockContext) {
  if (lessonId && (kind === 'lesson' || kind === 'workshop')) return data.progress.completedIds.includes(lessonId)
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
