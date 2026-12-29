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
  /** Where the PMBOK 8 covers each topic. Public: only sections and pages. */
  pmbok8?: GuideReference[]
  /** The same for the Scrum Guide. */
  scrumGuide?: GuideReference[]
  /** The same for a course with several official documents. */
  references?: GuideReference[]
}

export interface GuideReference {
  /** Number of the topic in the class. */
  topic: number
  name: string
  /** PMBOK 8 only: the book has two documents, each with its own page numbers. */
  part?: 'estandar' | 'guia'
  /** `references` only: code of the document. */
  document?: string
  section: string
  page?: number
  /** AWS documents are web pages. */
  url?: string
}

export interface CourseModule {
  moduleId: string
  title: string
  summary: string
  lessons: Lesson[]
  practiceAssessmentId?: string
  /** All its quizzes, in order, when there are several. */
  practiceAssessmentIds?: string[]
}

export interface Product {
  productId: string
  active: boolean
  /** Only sent to a signed-in visitor. */
  priceClp?: number
  /** Price once the promotion ends. Only with a session, and only if it is decided. */
  afterPromoClp?: number
}

/** Every course at one price for some days, and some free when buying several together. */
export interface Promo {
  name: string
  /** First moment without the promotion. */
  endsAt: string
  /** Of every `buy` courses in one payment, `pay` are charged. */
  buy: number
  pay: number
}

/** Discount for buying that many courses, or more, in one payment. */
export interface BundleTier {
  minCourses: number
  discountPercent: number
}

/** Price of several courses together, set by the API. */
export interface BundleQuote {
  courseIds: string[]
  /** Sum of their normal prices. */
  listClp: number
  /** What is charged. */
  totalClp: number
}

/** Courses that go well together, sold by name. */
export interface BundlePackage {
  packageId: string
  name: string
  courseIds: string[]
  /** Price of the courses that this person does not have. Only sent with a session. */
  offer?: BundleQuote | null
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
  contentNotice?: string
  modules: CourseModule[]
  studyPlan?: StudyPlan
  /** The API can save a personal plan for this course. */
  personalPlan?: boolean
}

export interface CatalogResponse {
  courses: (Course & { product: Product | null })[]
  /** Practice tests sold without a course. */
  practice?: {
    certificationId: string
    product: Product | null
    /** Questions in the purchase, when it is not the whole bank. */
    questionCount?: number
  }[]
  /** While it lasts, it takes the place of the bundles. */
  promo?: Promo | null
  /** Missing or null: this API does not sell bundles, and the site does not mention them. */
  bundles?: { tiers: BundleTier[]; packages: BundlePackage[] } | null
}

export interface AccessResponse {
  /** A course does not expire. */
  courses: { courseId: string; title: string; expiresAt: string | null }[]
  /** Open practice tests, on their own or with a course, and their last day. */
  practice: { certificationId: string; expiresAt: string | null }[]
  /** Tests that were bought and are over. */
  expiredPractice?: { certificationId: string; expiresAt: string }[]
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
  /** Right answers by topic. Missing: this API does not send them. */
  byDomain?: Record<string, { correct: number; total: number }> | null
}

export interface GradesResponse {
  grades: Grade[]
}

export type CheckoutResponse =
  | { kind: 'redirect'; url: string; token: string; simulated: boolean }
  | { kind: 'enrolled'; courseId?: string; certificationId?: string }

export interface Order {
  orderId: string
  /** Number that the payment gateway also shows. */
  buyOrder: string
  productId: string
  /** Missing: the site names the product by its course or certification. */
  productName?: string
  /** Empty when only practice tests were bought. */
  courseId: string
  certificationId?: string
  /** Several courses in one payment. `courseId` is empty. */
  courseIds?: string[]
  totalClp: number
  /** Sum of the normal prices, when it was a bundle. */
  listClp?: number
  status: 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED' | 'REFUNDED'
  /** Paid with the test gateway: nobody was charged. */
  simulated?: boolean
  createdAt: string
}

/** `GET /api/me/orders/:orderId/receipt`. Not a tax document. */
export interface ReceiptResponse {
  orderId: string
  buyOrder: string
  status: 'PAID' | 'REFUNDED'
  paidAt: string
  buyer: { name: string; email: string }
  /** `access` says for how long, ready to show. */
  items: { name: string; listClp?: number; paidClp: number; access: string }[]
  listClp: number
  totalClp: number
  payment: { simulated: boolean; cardLast4?: string; installments?: number; authorizationCode?: string }
  /** Missing in purchases made before the warning existed. */
  noWithdrawal?: { version: string; acceptedAt: string; text: string }
}

/** `GET /api/me`: only for its owner. */
export interface MeResponse {
  user: { name: string; email: string; createdAt: string }
  orders: Order[]
  certificates: { certificateId: string; courseId: string; courseTitle: string; approvedAt: string; status: string }[]
}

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

/** One part of a study session. */
export interface PlanBlock {
  /** Never changes: plans and ticks are saved with it. */
  blockId: string
  /** The API knows when a `lesson`, `workshop`, `quiz` or `exam` is done. The person ticks the rest. */
  kind: 'lesson' | 'workshop' | 'quiz' | 'exam' | 'exercise' | 'practice' | 'review'
  title: string
  /** Study time, without the break. */
  minutes: number
  lessonId?: string
  assessmentId?: string
  /** The file to work with. */
  resourceId?: string
  /**
   * `practice`: questions assigned to the block, from the bank of this site. Missing: the person chooses. A course
   * without a bank serves them in `/blocks/:blockId`.
   */
  questionIds?: string[]
  /** The block is read on screen, in steps: a case with its answers. The text comes from `/blocks/:blockId`. */
  content?: boolean
  /** Minutes of rest suggested after the block. It is not study time and nobody ticks it. */
  breakAfter?: number
}

/** `GET /api/campus/courses/:id/blocks/:blockId` */
export interface BlockContent {
  /** `content: true`. Markdown, in steps like a lesson. */
  body?: string
  /** `practice` of a course without a bank: its questions in order, with `correct` and `explanation`. */
  questions?: AttemptQuestion[]
}

export interface PlanSession {
  kind: 'lesson' | 'workshop' | 'exam'
  title: string
  minutes: number
  lessonId?: string
  assessmentId?: string
  /** Missing: the session is only its class, workshop or exam. */
  blocks?: PlanBlock[]
}

/** The rhythm that the course suggests. */
export interface StudyPlan {
  weeks: number
  sessionsPerWeek: number
  calendar: { week: number; sessions: PlanSession[] }[]
}

/** The calendar that the person made, saved in the account. */
export interface PersonalPlan {
  /** Start of the plan. A change keeps it, and the limit; a new plan has new ones. */
  startDate: string
  /** Three months after the start. */
  limitDate: string
  weekdays: number[]
  minutesPerDay: number
  days: { date: string; blockIds: string[] }[]
}

export interface CampusCourseResponse {
  course: Course
  enrollment: { expiresAt: string | null }
  progress: { total: number; completed: number; ratio: number; completedIds: string[]; lastLessonId: string | null }
  assessments: AssessmentConfig[]
  resources: CourseResource[]
  /** Null: not made yet. Missing: this API does not save plans, and the site does not offer them. */
  personalPlan?: PersonalPlan | null
  /** Blocks that the person ticked. Missing: this API does not save ticks. */
  tickedBlockIds?: string[]
}

export interface LessonAudio {
  audioId: string
  title: string
  /** Heading of the class, as its text writes it, under which the player goes. */
  section: string
  seconds: number
}

export interface LessonResponse {
  module: { moduleId: string; title: string }
  lesson: Lesson
  /** Narrations of the class. Only with a current purchase. */
  audio?: LessonAudio[]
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
