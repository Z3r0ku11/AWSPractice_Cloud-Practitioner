/**
 * Earned value, estimating and risk formulas. Every function returns null when an input is not a finite
 * number or when the result would divide by zero, so a missing value is never shown as 0.
 * Percentages are fractions (0.4 for 40 %).
 */
const ok = (...xs: number[]) => xs.every((x) => Number.isFinite(x))
const div = (a: number, b: number): number | null => (ok(a, b) && b !== 0 ? a / b : null)

/** PV = planned % complete × BAC */
export const pv = (bac: number, plannedPct: number): number | null => (ok(bac, plannedPct) ? bac * plannedPct : null)
/** EV = actual % complete × BAC */
export const ev = (bac: number, actualPct: number): number | null => (ok(bac, actualPct) ? bac * actualPct : null)
/** AC from EV and CV: AC = EV − CV */
export const acFromCv = (evValue: number, cvValue: number): number | null =>
  ok(evValue, cvValue) ? evValue - cvValue : null
/** BAC from EV and the actual % complete: BAC = EV / % complete */
export const bacFromEv = (evValue: number, actualPct: number): number | null => div(evValue, actualPct)
/** CV = EV − AC (negative: over budget) */
export const cv = (evValue: number, acValue: number): number | null =>
  ok(evValue, acValue) ? evValue - acValue : null
/** SV = EV − PV (negative: behind schedule) */
export const sv = (evValue: number, pvValue: number): number | null =>
  ok(evValue, pvValue) ? evValue - pvValue : null
/** CPI = EV / AC */
export const cpi = (evValue: number, acValue: number): number | null => div(evValue, acValue)
/** SPI = EV / PV */
export const spi = (evValue: number, pvValue: number): number | null => div(evValue, pvValue)

/** EAC when current cost performance continues: EAC = BAC / CPI */
export const eacTypical = (bac: number, cpiValue: number): number | null => div(bac, cpiValue)
/** EAC when the variance is atypical (one-off): EAC = AC + (BAC − EV) */
export const eacAtypical = (bac: number, evValue: number, acValue: number): number | null =>
  ok(bac, evValue, acValue) ? acValue + (bac - evValue) : null
/** EAC when cost and schedule both drive the rest of the work: EAC = AC + (BAC − EV) / (CPI × SPI) */
export const eacCombined = (bac: number, evValue: number, acValue: number, cpiValue: number, spiValue: number): number | null => {
  const rest = div(bac - evValue, cpiValue * spiValue)
  return rest === null || !ok(acValue) ? null : acValue + rest
}
/** ETC = EAC − AC */
export const etc = (eacValue: number, acValue: number): number | null =>
  ok(eacValue, acValue) ? eacValue - acValue : null
/** VAC = BAC − EAC */
export const vac = (bac: number, eacValue: number): number | null => (ok(bac, eacValue) ? bac - eacValue : null)
/** TCPI to finish on the original budget: (BAC − EV) / (BAC − AC) */
export const tcpiBac = (bac: number, evValue: number, acValue: number): number | null =>
  div(bac - evValue, bac - acValue)
/** TCPI to finish on a revised estimate: (BAC − EV) / (EAC − AC) */
export const tcpiEac = (bac: number, evValue: number, acValue: number, eacValue: number): number | null =>
  div(bac - evValue, eacValue - acValue)

export interface PertResult {
  expected: number
  stdDev: number
  variance: number
}
/** Three-point (beta) estimate: (O + 4M + P) / 6, standard deviation (P − O) / 6. Null unless O ≤ M ≤ P. */
export function pert(optimistic: number, mostLikely: number, pessimistic: number): PertResult | null {
  if (!ok(optimistic, mostLikely, pessimistic)) return null
  if (optimistic > mostLikely || mostLikely > pessimistic) return null
  const stdDev = (pessimistic - optimistic) / 6
  return { expected: (optimistic + 4 * mostLikely + pessimistic) / 6, stdDev, variance: stdDev * stdDev }
}

export interface Risk {
  /** Probability as a fraction between 0 and 1. */
  probability: number
  /** Impact in money: negative for a threat, positive for an opportunity. */
  impact: number
}
/** EMV = Σ probability × impact. Null for an invalid probability. */
export function emv(risks: readonly Risk[]): number | null {
  let total = 0
  for (const r of risks) {
    if (!ok(r.probability, r.impact) || r.probability < 0 || r.probability > 1) return null
    total += r.probability * r.impact
  }
  return total
}
