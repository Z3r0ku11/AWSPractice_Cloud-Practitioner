import { expect, test } from 'vitest'
import { freeCourses, lastDay, nextDay, toNextFree } from './promo'

const promo = { name: 'Lanzamiento', endsAt: '2027-02-03T03:00:00Z', buy: 3, pay: 2 }

test('one of every three courses is free', () => {
  expect([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => freeCourses(promo, n))).toEqual([0, 0, 1, 1, 1, 2, 2, 2, 3])
})

test('the next free course is offered only if there are courses left to reach it', () => {
  expect(toNextFree(promo, 0, 6)).toBe(3)
  expect(toNextFree(promo, 2, 6)).toBe(1)
  expect(toNextFree(promo, 3, 6)).toBe(3)
  expect(toNextFree(promo, 3, 5)).toBeUndefined()
  expect(toNextFree(promo, 6, 6)).toBeUndefined()
})

test('dates are those of Chile, and the last day still has the promotion', () => {
  expect(lastDay(promo)).toBe('2 de febrero')
  expect(nextDay(promo)).toBe('3 de febrero')
})
