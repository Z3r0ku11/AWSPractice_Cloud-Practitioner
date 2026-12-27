import { describe, expect, it } from 'vitest'
import { limitOf, replan, schedule, suggest, weekdayOf, type TimedBlock } from './planSchedule'

const block = (blockId: string, minutes: number, kind = 'lesson'): TimedBlock => ({ blockId, minutes, kind })
/** 35 sessions of two hours, in four blocks, and a mock exam of four hours. */
const course = [
  ...Array.from({ length: 35 }, (_, i) => [block(`${i}a`, 10), block(`${i}b`, 25), block(`${i}c`, 40), block(`${i}d`, 45)]).flat(),
  block('final', 240, 'exam'),
]
const START = '2026-01-05' // Monday
const three = { weekdays: [1, 3, 5], minutesPerDay: 120 }

describe('personal study plan', () => {
  it('counts three months, also from a day that the last month does not have', () => {
    expect(limitOf('2026-01-05')).toBe('2026-04-05')
    expect(limitOf('2025-11-30')).toBe('2026-02-28')
    expect(limitOf('2026-10-31')).toBe('2027-01-31')
  })

  it('fits the suggested rhythm in 12 weeks, in order, on the chosen days and within the daily time', () => {
    const days = schedule(course, three, START, limitOf(START))!
    expect(days).toHaveLength(36)
    expect(days.at(-1)).toEqual({ date: '2026-03-27', blockIds: ['final'] })
    expect(days.flatMap((d) => d.blockIds)).toEqual(course.map((b) => b.blockId))
    expect(new Set(days.map((d) => weekdayOf(d.date)))).toEqual(new Set([1, 3, 5]))
  })

  it('does not go past the limit, and says what would fit', () => {
    const two = { weekdays: [1, 3], minutesPerDay: 120 }
    expect(schedule(course, two, START, limitOf(START))).toBeNull()
    const options = suggest(course, two, START, limitOf(START))
    expect(options).toEqual([{ weekdays: [1, 3], minutesPerDay: 240 }, { weekdays: [1, 2, 3], minutesPerDay: 120 }])
    for (const o of options) expect(schedule(course, o, START, limitOf(START))).not.toBeNull()
  })

  it('uses the last day, but not the next one', () => {
    const one = [block('a', 30), block('b', 30)]
    const daily = { weekdays: [1, 2, 3, 4, 5, 6, 7], minutesPerDay: 30 }
    expect(schedule(one, daily, '2026-04-04', '2026-04-05')).toHaveLength(2)
    expect(schedule(one, daily, '2026-04-05', '2026-04-05')).toBeNull()
  })

  it('refuses a day shorter than a block, and days that do not exist', () => {
    expect(schedule(course, { weekdays: [1, 2, 3, 4, 5], minutesPerDay: 30 }, START, '2030-01-01')).toBeNull()
    expect(schedule(course, { weekdays: [], minutesPerDay: 120 }, START, '2030-01-01')).toBeNull()
    expect(schedule(course, { weekdays: [0, 1], minutesPerDay: 120 }, START, '2030-01-01')).toBeNull()
  })

  it('places again only what is pending', () => {
    const blocks = [block('a', 60), block('b', 60), block('c', 60)]
    const current = [{ date: '2026-01-05', blockIds: ['a', 'b'] }, { date: '2026-01-07', blockIds: ['c'] }]
    expect(replan(current, blocks, new Set(['a']), { weekdays: [4], minutesPerDay: 120 }, '2026-01-08', '2026-04-05')).toEqual([
      { date: '2026-01-05', blockIds: ['a'] },
      { date: '2026-01-08', blockIds: ['b', 'c'] },
    ])
  })

  it('keeps a session together when it fits in a day, and splits it when it does not', () => {
    const inSession = (session: number) => [30, 40, 30].map((m, i) => ({ ...block(`${session}${'abc'[i]}`, m), session }))
    const blocks = [...inSession(1), ...inSession(2)]
    const daily = (minutesPerDay: number) =>
      schedule(blocks, { weekdays: [1, 2, 3, 4, 5, 6, 7], minutesPerDay }, START, limitOf(START))!.map((d) => d.blockIds.join(' '))
    // 20 minutes are left, but the next session is not started for them.
    expect(daily(130)).toEqual(['1a 1b 1c', '2a 2b 2c'])
    expect(daily(200)).toEqual(['1a 1b 1c 2a 2b 2c'])
    expect(daily(70)).toEqual(['1a 1b', '1c 2a', '2b 2c'])
  })
})
