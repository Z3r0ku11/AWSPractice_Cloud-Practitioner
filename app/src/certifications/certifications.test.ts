import { describe, expect, it } from 'vitest'
import { certifications, getCertification } from './index'

describe('certification registry', () => {
  it('resolves each registered id', () => {
    for (const c of certifications) expect(getCertification(c.id)).toBe(c)
    expect(certifications.map((c) => c.id)).toEqual(['clf-c02', 'aif-c01', 'saa-c03', 'pmp-2026'])
  })

  it('returns undefined for unknown ids', () => {
    expect(getCertification('nope')).toBeUndefined()
  })

  it('has unique ids and domain weights that sum to 100', () => {
    expect(new Set(certifications.map((c) => c.id)).size).toBe(certifications.length)
    for (const c of certifications) {
      expect(c.domains.reduce((s, d) => s + d.weightPercent, 0)).toBe(100)
      expect(new Set(c.domains.map((d) => d.id)).size).toBe(c.domains.length)
    }
  })

  it('matches the official domain weights used by the plan', () => {
    const w = (id: string) => getCertification(id)?.domains.map((d) => d.weightPercent)
    expect(w('clf-c02')).toEqual([24, 30, 34, 12])
    expect(w('aif-c01')).toEqual([20, 24, 28, 14, 14])
    expect(w('saa-c03')).toEqual([30, 26, 24, 20])
    expect(w('pmp-2026')).toEqual([33, 41, 26])
  })

  it('starts every certification without a bank and en-preparacion (Spanish-first); the bank is resolved at runtime', () => {
    for (const c of certifications) {
      expect(c.bankId).toBeNull()
      expect(c.availability).toBe('en-preparacion')
    }
    expect(getCertification('pmp-2026')?.exam?.passingScore).toBeNull()
  })

  it('defines the PMP ECO outline: 26 tasks and 138 enablers, only for PMP', () => {
    const tasks = getCertification('pmp-2026')?.ecoTasks ?? []
    expect(tasks).toHaveLength(26)
    expect(new Set(tasks.map((t) => t.id)).size).toBe(26)
    expect(tasks.reduce((s, t) => s + t.enablerCount, 0)).toBe(138)
    for (const c of certifications.filter((x) => x.id !== 'pmp-2026')) expect(c.ecoTasks).toBeUndefined()
  })
})
