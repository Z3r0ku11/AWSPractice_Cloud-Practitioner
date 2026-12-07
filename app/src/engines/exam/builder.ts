import type { DomainConfig } from '../../certifications/types'
import type { Question } from '../../types/question'
import { createRng, shuffle } from '../quiz/rng'

export interface DomainQuota {
  domainId: string
  weightPercent: number
  /** Questions this domain contributes to the exam. */
  quota: number
  /** Distinct bank questions available in the domain. */
  available: number
}

export interface ExamPlan {
  /** Requested exam size. */
  total: number
  quotas: DomainQuota[]
  /** Domains whose bank cannot supply their quota. */
  shortfall: DomainQuota[]
  /** false when the size is invalid or any domain cannot supply its quota. */
  sufficient: boolean
}

/** Largest-remainder allocation: integer quotas that sum to `total` and follow the weights. */
export function allocateByWeight(total: number, weights: readonly number[]): number[] {
  const sum = weights.reduce((s, w) => s + w, 0)
  if (total <= 0 || sum <= 0) return weights.map(() => 0)
  const exact = weights.map((w) => (total * w) / sum)
  const base = exact.map((x) => Math.floor(x))
  let left = total - base.reduce((s, x) => s + x, 0)
  const order = exact
    .map((x, i) => ({ i, rem: x - Math.floor(x) }))
    .sort((a, b) => b.rem - a.rem || a.i - b.i)
  for (const { i } of order) {
    if (left <= 0) break
    base[i] += 1
    left -= 1
  }
  return base
}

const uniqueByDomain = (bank: readonly Question[], domainId: string): Question[] => {
  const seen = new Set<string>()
  return bank.filter((q) => {
    if (q.domainId !== domainId || seen.has(q.questionId)) return false
    seen.add(q.questionId)
    return true
  })
}

/** Quota per domain for an exam of `total` questions, and whether the bank can supply it. */
export function planExam(bank: readonly Question[], domains: readonly DomainConfig[], total: number): ExamPlan {
  const size = Number.isFinite(total) ? Math.max(0, Math.floor(total)) : 0
  const quotas = allocateByWeight(
    size,
    domains.map((d) => d.weightPercent),
  ).map<DomainQuota>((quota, i) => ({
    domainId: domains[i].id,
    weightPercent: domains[i].weightPercent,
    quota,
    available: uniqueByDomain(bank, domains[i].id).length,
  }))
  const shortfall = quotas.filter((q) => q.available < q.quota)
  return { total: size, quotas, shortfall, sufficient: size > 0 && shortfall.length === 0 }
}

export interface BuiltExam {
  plan: ExamPlan
  /** Empty when the bank is insufficient. Never contains the same questionId twice. */
  questions: Question[]
}

/**
 * Builds an exam following the domain weights. Deterministic for a given seed. Questions without a
 * configured domain are never used because they cannot be weighted.
 */
export function buildExam(
  bank: readonly Question[],
  domains: readonly DomainConfig[],
  o: { count: number; seed: number },
): BuiltExam {
  const plan = planExam(bank, domains, o.count)
  if (!plan.sufficient) return { plan, questions: [] }
  const rng = createRng(o.seed)
  const picked = plan.quotas.flatMap((q) => shuffle(uniqueByDomain(bank, q.domainId), rng).slice(0, q.quota))
  return { plan, questions: shuffle(picked, rng) }
}
