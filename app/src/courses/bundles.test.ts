import { expect, test } from 'vitest'
import { bundlePath, discountFor, listText, minCourses, nextTier, parseCourses } from './bundles'

const tiers = [
  { minCourses: 3, discountPercent: 25 },
  { minCourses: 2, discountPercent: 15 },
  { minCourses: 6, discountPercent: 35 },
]

test('the discount grows with the number of courses', () => {
  expect(minCourses(tiers)).toBe(2)
  expect([1, 2, 3, 5, 6, 7].map((n) => discountFor(tiers, n))).toEqual([0, 15, 25, 25, 35, 35])
})

test('the next step is offered only if there are courses left to reach it', () => {
  expect(nextTier(tiers, 2, 6)).toEqual({ missing: 1, discountPercent: 25 })
  expect(nextTier(tiers, 3, 6)).toEqual({ missing: 3, discountPercent: 35 })
  expect(nextTier(tiers, 3, 5)).toBeUndefined()
  expect(nextTier(tiers, 6, 6)).toBeUndefined()
})

test('an address only chooses courses that are on sale, once each', () => {
  expect(bundlePath(['a', 'b'])).toBe('/paquetes?cursos=a,b')
  expect(parseCourses('b,x,b,a', ['a', 'b', 'c'])).toEqual(['a', 'b'])
  expect(parseCourses(null, ['a'])).toEqual([])
})

test('course names read as a sentence', () => {
  expect(listText(['CAPM', 'Scrum Master', 'PMP'])).toBe('CAPM, Scrum Master y PMP')
})
