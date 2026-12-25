/**
 * Personal study plan: puts the blocks of a course on the days the person chose, in order, within three months.
 * The API runs these same rules when it saves a plan. The file has no imports, so both sides can keep one copy.
 * Dates are calendar days, `YYYY-MM-DD`. Weekdays go from 1 (Monday) to 7 (Sunday).
 */
export const PLAN_MONTHS = 3
export const TIME_OPTIONS = [30, 45, 60, 90, 120, 150, 180, 240] as const

export interface TimedBlock {
  blockId: string
  kind: string
  minutes: number
  /** Blocks of one session go together when they fit in a day. */
  session?: number
}

export interface PlanSettings {
  weekdays: readonly number[]
  minutesPerDay: number
}

export interface PlanDay {
  date: string
  blockIds: string[]
}

const parse = (date: string) => new Date(`${date}T00:00:00Z`)
const text = (date: Date) => date.toISOString().slice(0, 10)

export function addDays(date: string, days: number): string {
  const d = parse(date)
  d.setUTCDate(d.getUTCDate() + days)
  return text(d)
}

export const weekdayOf = (date: string) => parse(date).getUTCDay() || 7

/** Last day a plan may use: the same day three months later, or the end of that month if it is shorter. */
export function limitOf(startDate: string): string {
  const d = parse(startDate)
  const day = d.getUTCDate()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + PLAN_MONTHS + 1, 0)
  d.setUTCDate(Math.min(day, d.getUTCDate()))
  return text(d)
}

/** A mock exam runs in one go, so it takes a day of its own when it is longer than the daily time. Nothing else may be. */
export const shortestDay = (blocks: readonly TimedBlock[]) =>
  Math.max(0, ...blocks.filter((b) => b.kind !== 'exam').map((b) => b.minutes))

export const isValid = (blocks: readonly TimedBlock[], { weekdays, minutesPerDay }: PlanSettings) =>
  weekdays.length > 0 &&
  new Set(weekdays).size === weekdays.length &&
  weekdays.every((d) => Number.isInteger(d) && d >= 1 && d <= 7) &&
  Number.isInteger(minutesPerDay) &&
  minutesPerDay >= shortestDay(blocks) &&
  minutesPerDay <= 480

/** Whether the block goes on the next day: no time left, or it opens a session that fits whole in a day but not in the rest of this one. */
function waits(blocks: readonly TimedBlock[], i: number, used: number, minutesPerDay: number): boolean {
  if (used === 0) return false
  if (used + blocks[i].minutes > minutesPerDay) return true
  const { session } = blocks[i]
  if (session === undefined || blocks[i - 1].session === session) return false
  const whole = blocks.filter((b) => b.session === session).reduce((n, b) => n + b.minutes, 0)
  return whole <= minutesPerDay && used + whole > minutesPerDay
}

/** The blocks by day, from `from` on. Null when they do not fit until `limit`, or the settings are not valid. */
export function schedule(
  blocks: readonly TimedBlock[],
  settings: PlanSettings,
  from: string,
  limit: string,
): PlanDay[] | null {
  if (!isValid(blocks, settings)) return null
  const days: PlanDay[] = []
  let i = 0
  for (let date = from; i < blocks.length; date = addDays(date, 1)) {
    if (date > limit) return null
    if (!settings.weekdays.includes(weekdayOf(date))) continue
    const day: PlanDay = { date, blockIds: [] }
    let used = 0
    while (i < blocks.length && !waits(blocks, i, used, settings.minutesPerDay)) {
      day.blockIds.push(blocks[i].blockId)
      used += blocks[i].minutes
      i += 1
    }
    days.push(day)
  }
  return days
}

/** What is done keeps its day. Only the rest is placed again, from `from` on. */
export function replan(
  current: readonly PlanDay[],
  blocks: readonly TimedBlock[],
  done: ReadonlySet<string>,
  settings: PlanSettings,
  from: string,
  limit: string,
): PlanDay[] | null {
  const pending = schedule(
    blocks.filter((b) => !done.has(b.blockId)),
    settings,
    from,
    limit,
  )
  if (!pending) return null
  const byDate = new Map<string, string[]>()
  for (const { date, blockIds } of current) {
    const kept = blockIds.filter((id) => done.has(id))
    if (kept.length > 0) byDate.set(date, kept)
  }
  for (const { date, blockIds } of pending) byDate.set(date, [...(byDate.get(date) ?? []), ...blockIds])
  return [...byDate].map(([date, blockIds]) => ({ date, blockIds })).sort((a, b) => a.date.localeCompare(b.date))
}

/** The smallest changes that make the blocks fit: more time on the same days, or more days with the same time. */
export function suggest(blocks: readonly TimedBlock[], settings: PlanSettings, from: string, limit: string): PlanSettings[] {
  const works = (s: PlanSettings) => schedule(blocks, s, from, limit) !== null
  const options: PlanSettings[] = []
  const minutesPerDay = TIME_OPTIONS.find((m) => m > settings.minutesPerDay && works({ ...settings, minutesPerDay: m }))
  if (minutesPerDay) options.push({ ...settings, minutesPerDay })
  let weekdays = [...settings.weekdays]
  for (const day of [1, 2, 3, 4, 5, 6, 7].filter((d) => !settings.weekdays.includes(d))) {
    weekdays = [...weekdays, day].sort()
    if (works({ ...settings, weekdays })) {
      options.push({ ...settings, weekdays })
      break
    }
  }
  return options
}
