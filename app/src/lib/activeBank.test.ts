import { describe, expect, it } from 'vitest'
import { getCertification } from '../certifications'
import type { CatalogCounts } from '../types/question'
import { bankScope, isInsufficient, pickActiveBank, resolveCert } from './activeBank'

const clf = getCertification('clf-c02')!
const bank = (over: Partial<CatalogCounts['certifications'][string]['banks'][number]> = {}) => ({
  bankId: 'clf-c02-es',
  language: 'es',
  version: '1.0.0',
  lifecycle: 'ACTIVE' as const,
  total: 10,
  ...over,
})
const counts = (banks: ReturnType<typeof bank>[]): CatalogCounts => ({
  certifications: { 'clf-c02': { total: 0, byDomain: {}, byType: {}, banks } },
})

describe('resolveCert', () => {
  it('without counts or without the certification: no bank, en-preparacion, 0 active', () => {
    for (const c of [null, { certifications: {} } as CatalogCounts]) {
      const r = resolveCert(clf, c)
      expect(r).toMatchObject({ bankId: null, availability: 'en-preparacion', activeTotal: 0, scope: null })
    }
  })

  it('uses the ACTIVE bank and builds its scope', () => {
    const r = resolveCert(clf, counts([bank()]))
    expect(r).toMatchObject({ bankId: 'clf-c02-es', bankVersion: '1.0.0', availability: 'disponible', activeTotal: 10 })
    expect(r.scope).toBe('clf-c02-es@1.0.0')
    expect(bankScope({ bankId: 'a', version: 'b' })).toBe('a@b')
  })

  it('never sums or selects INACTIVE, ARCHIVED or QUARANTINE banks', () => {
    const r = resolveCert(
      clf,
      counts([
        bank({ bankId: 'clf-c02', language: 'en', lifecycle: 'INACTIVE', total: 1438 }),
        bank({ bankId: 'x', lifecycle: 'ARCHIVED', total: 5 }),
        bank({ bankId: 'y', lifecycle: 'QUARANTINE', total: 7 }),
      ]),
    )
    expect(r).toMatchObject({ bankId: null, activeTotal: 0, availability: 'en-preparacion' })
    expect(resolveCert(clf, counts([bank({ total: 3 }), bank({ bankId: 'old', lifecycle: 'INACTIVE', total: 99 })])).activeTotal).toBe(3)
  })

  it('does not mutate the static config', () => {
    resolveCert(clf, counts([bank()]))
    expect(clf.bankId).toBeNull()
    expect(clf.availability).toBe('en-preparacion')
  })
})

describe('pickActiveBank', () => {
  it('prefers Spanish, then the largest, and ignores empty banks', () => {
    expect(pickActiveBank([bank({ bankId: 'en', language: 'en', total: 50 }), bank({ bankId: 'es', total: 5 })])?.bankId).toBe('es')
    expect(pickActiveBank([bank({ bankId: 'a', total: 5 }), bank({ bankId: 'b', total: 9 })])?.bankId).toBe('b')
    expect(pickActiveBank([bank({ total: 0 })])).toBeNull()
  })
})

describe('isInsufficient', () => {
  it('is true for 0 or unknown counts', () => {
    expect(isInsufficient(0, null)).toBe(true)
    expect(isInsufficient(null, null)).toBe(true)
    expect(isInsufficient(1, null)).toBe(false)
  })
  it('requires the full exam size only when asked', () => {
    expect(isInsufficient(10, clf.exam)).toBe(false)
    expect(isInsufficient(10, clf.exam, { requireFullExam: true })).toBe(true)
    expect(isInsufficient(65, clf.exam, { requireFullExam: true })).toBe(false)
  })
})
