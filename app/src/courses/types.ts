/** Responses of the courses API used by this site (subset of the API contract). */
export interface Lesson {
  lessonId: string
  title: string
  /** `reading` when missing. `workshop` marks a guided activity. */
  kind?: string
  estimatedMinutes: number
  /** Markdown. Empty in public responses, except for the sample lesson. */
  body: string
  isSample?: boolean
}

export interface CourseModule {
  moduleId: string
  title: string
  summary: string
  lessons: Lesson[]
  practiceAssessmentId?: string
}

export interface Product {
  productId: string
  active: boolean
  /** Only sent to a signed-in visitor. */
  priceClp?: number
}

export interface Course {
  courseId: string
  title: string
  level: string
  summary: string
  audience: string
  generalObjective: string
  durationHours: number
  approvalCriteria: string
  certificateType: string
  accessDays: number | null
  contentNotice?: string
  modules: CourseModule[]
}

export interface CatalogResponse {
  courses: (Course & { product: Product | null })[]
  /** Practice tests sold without a course. */
  practice?: { certificationId: string; product: Product | null }[]
}

export interface AccessResponse {
  courses: { courseId: string; title: string; expiresAt: string | null }[]
  practice: { certificationId: string; expiresAt: string | null }[]
}

export interface Grade {
  attemptId: string
  courseId: string
  courseTitle: string
  assessmentId: string
  title: string
  kind: 'practice' | 'final'
  /** From 0 to 1, like `passingScore`. */
  score: number
  passingScore: number
  passed: boolean
  submittedAt: string
}

export interface GradesResponse {
  grades: Grade[]
}

export type CheckoutResponse =
  | { kind: 'redirect'; url: string; token: string; simulated: boolean }
  | { kind: 'enrolled'; courseId?: string; certificationId?: string }

export interface DashboardResponse {
  courses: {
    courseId: string
    title: string
    enrollment: { expiresAt: string | null; daysLeft: number | null; expiringSoon: boolean }
    progress: { total: number; completed: number; ratio: number }
    continue: { lessonId: string; title: string; allDone: boolean } | null
    certificateId: string | null
  }[]
}

export interface AssessmentConfig {
  assessmentId: string
  kind: 'practice' | 'final'
  title: string
  questionCount: number
  timeLimitSeconds: number | null
  passingScore: number
  maxAttempts: number | null
}

export interface CourseResource {
  resourceId: string
  title: string
  /** Kind of file for people («Word»), not an extension. */
  format: string
  /** File name with its extension. */
  downloadName: string
  /** Classes that use it. Missing: material of the whole course. */
  lessonIds?: string[]
}

export interface CampusCourseResponse {
  course: Course
  enrollment: { expiresAt: string | null }
  progress: { total: number; completed: number; ratio: number; completedIds: string[]; lastLessonId: string | null }
  assessments: AssessmentConfig[]
  resources: CourseResource[]
}

export interface LessonResponse {
  module: { moduleId: string; title: string }
  lesson: Lesson
}

export interface ActivityResponse {
  completed: boolean
  /** Total time read, and the time that completes the lesson. */
  secondsSpent?: number
  requiredSeconds?: number
}

export interface EligibilityResponse {
  config: AssessmentConfig
  attemptsUsed: number
  openAttemptId: string | null
  canStart: boolean
  reasons: string[]
}

export interface AttemptQuestion {
  questionId: string
  type: 'single' | 'multiple' | 'truefalse'
  stem: string
  domain: string
  /** `correct` and `rationale` only arrive after the attempt is submitted. */
  choices: { id: string; text: string; correct?: boolean; rationale?: string }[]
  answer: { choiceIds: string[]; flagged: boolean } | null
  explanation?: string
  reference?: string
}

export interface AttemptView {
  attemptId: string
  kind: 'practice' | 'final'
  title: string
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'EXPIRED_GRADED'
  remainingSeconds: number | null
  score: number | null
  passed: boolean | null
  byDomain: Record<string, { correct: number; total: number }> | null
  passingScore: number
  questions: AttemptQuestion[]
  certificateId?: string | null
}

export type VerifyResponse =
  | {
      found: true
      certificateId: string
      status: string
      studentName: string
      courseTitle: string
      hours: number
      approvedAt: string
      scope: string
    }
  | { found: false }
