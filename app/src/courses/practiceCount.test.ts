import { expect, test } from 'vitest'
import { soldCount } from './practiceCount'
import type { CatalogResponse } from './types'

const ready = (data: Partial<CatalogResponse>) => ({ status: 'ready' as const, data: { courses: [], ...data } })
const promo = { name: 'Lanzamiento', endsAt: '2027-02-03T03:00:00Z', buy: 3, pay: 2 }

test('the full bank is never announced when only a part is sold, or when that is not known', () => {
  expect(soldCount(ready({ promo, practice: [{ certificationId: 'pmp-2026', questionCount: 180, product: null }] }), 'pmp-2026', 912)).toBe(180)
  expect(soldCount(ready({ promo, practice: [{ certificationId: 'pmp-2026', product: null }] }), 'pmp-2026', 912)).toBeNull()
  expect(soldCount({ status: 'loading' }, 'pmp-2026', 912)).toBeNull()
})

test('without a promotion or without the API the bank is announced', () => {
  expect(soldCount(ready({}), 'pmp-2026', 912)).toBe(912)
  expect(soldCount({ status: 'idle' }, 'pmp-2026', 912)).toBe(912)
})
