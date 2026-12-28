import { getCertification } from '../certifications'
import { listText } from './bundles'
import { lessonTitle, quizzesAfterPlan } from './courseItems'
import { outlineOf } from './outlines'
import { blockDone, courseBlocks, linkOf, type BlockContext } from './planBlocks'
import type { Access } from './access'
import type { DashboardResponse, Grade, GradesResponse, MeResponse, Order } from './types'
import type { useApi } from './useApi'

type Loaded<T> = ReturnType<typeof useApi<T>>

/** What the sections of the private area share. Each part loads, and fails, on its own. */
export interface SpaceData {
  access: Access
  me: Loaded<MeResponse>
  board: Loaded<DashboardResponse>
  grades: Loaded<GradesResponse>
}

/** Practice tests that end within this many days are worth a notice. */
export const EXPIRY_NOTICE_DAYS = 30
const DAY = 86_400_000

export interface NextStep {
  title: string
  to: string
  /** Day of the personal plan, `YYYY-MM-DD`. */
  date?: string
}

/** The first thing left to do in a course, and how far behind the personal plan is. Null when nothing is left. */
export function nextStep(context: BlockContext, now: string): { next: NextStep | null; late: number } {
  const { courseId, data, certificationId } = context
  // What nobody records can never be finished, so it cannot be what comes next.
  const pending = courseBlocks(data).filter((b) => blockDone(b, context) === false)
  const plan = data.personalPlan && now <= data.personalPlan.limitDate ? data.personalPlan : null
  const dateOf = (id: string) => plan?.days.find((d) => d.blockIds.includes(id))?.date
  const late = pending.filter((b) => (dateOf(b.blockId) ?? now) < now).length
  const block = pending[0]
  const passed = new Set(context.grades?.grades.filter((g) => g.passed).map((g) => g.assessmentId))
  const quiz = !block || block.kind === 'exam' ? quizzesAfterPlan(data).find((a) => !passed.has(a.assessmentId)) : undefined
  if (quiz) return { next: { title: quiz.title, to: `/campus/${courseId}/evaluacion/${quiz.assessmentId}` }, late }
  if (!block) return { next: null, late }
  const to = linkOf(block, courseId, certificationId) ?? `/campus/${courseId}`
  return { next: { title: lessonTitle(block.title), to, date: dateOf(block.blockId) }, late }
}

/** What to go over again in the courses: quizzes never passed, with their latest result, lowest first. */
export function toReview(grades: readonly Grade[], limit = 3): Grade[] {
  const passed = new Set(grades.filter((g) => g.passed).map((g) => g.assessmentId))
  const latest = new Map<string, Grade>()
  for (const g of grades) {
    const seen = latest.get(g.assessmentId)
    if (!passed.has(g.assessmentId) && (!seen || g.submittedAt > seen.submittedAt)) latest.set(g.assessmentId, g)
  }
  return [...latest.values()].sort((a, b) => a.score - b.score).slice(0, limit)
}

/** Topic of a quiz that covers several. It says nothing by itself, and the quiz is already listed by its name. */
const NO_TOPIC = 'General'

/** Topics with the fewest right answers in the latest attempt of each quiz, only those below the pass mark. */
export function weakTopics(grades: readonly Grade[], limit = 3) {
  const latest = new Map<string, Grade>()
  for (const g of grades) if (g.submittedAt > (latest.get(g.assessmentId)?.submittedAt ?? '')) latest.set(g.assessmentId, g)
  const topics = new Map<string, { courseId: string; topic: string; correct: number; total: number; mark: number }>()
  for (const g of latest.values()) {
    for (const [topic, { correct, total }] of Object.entries(g.byDomain ?? {})) {
      if (topic === NO_TOPIC) continue
      const key = `${g.courseId}|${topic}`
      const sum = topics.get(key) ?? { courseId: g.courseId, topic, correct: 0, total: 0, mark: 0 }
      topics.set(key, { ...sum, correct: sum.correct + correct, total: sum.total + total, mark: Math.max(sum.mark, g.passingScore) })
    }
  }
  return [...topics.values()]
    .filter((t) => t.total > 0 && t.correct / t.total < t.mark)
    .sort((a, b) => a.correct / a.total - b.correct / b.total)
    .slice(0, limit)
}

/** Days left, rounded up; 0 or less when it is over. */
export const daysLeft = (until: string, now: number) => Math.ceil((Date.parse(until) - now) / DAY)

export const ORDER_STATUS: Record<Order['status'], { label: string; badge: string }> = {
  PAID: { label: 'Pagado', badge: 'badge badge-ok' },
  PENDING: { label: 'Sin confirmar', badge: 'badge badge-warn' },
  FAILED: { label: 'Rechazado', badge: 'badge badge-bad' },
  CANCELLED: { label: 'Cancelado', badge: 'badge' },
  REFUNDED: { label: 'Devuelto', badge: 'badge' },
}

export function orderName({ productName, courseId, courseIds, certificationId, productId }: Order): string {
  if (productName) return productName
  if (courseIds && courseIds.length > 0) return `${courseIds.length} cursos: ${listText(courseIds.map((id) => outlineOf(id)?.exam ?? id))}`
  if (certificationId) return `Pruebas de práctica ${getCertification(certificationId)?.code ?? certificationId}`
  return outlineOf(courseId)?.title ?? (courseId || productId)
}

/** Unconfirmed purchases of the last day. An older one is a payment that somebody left halfway. */
export const recentPending = (orders: readonly Order[], now: number) =>
  orders.filter((o) => o.status === 'PENDING' && now - Date.parse(o.createdAt) < DAY)

/** Only what was charged has a receipt. */
export const hasReceipt = ({ status }: Order) => status === 'PAID' || status === 'REFUNDED'
export const ORDERS = '/mi-espacio/compras'

export const newestFirst = (orders: readonly Order[]) => [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
