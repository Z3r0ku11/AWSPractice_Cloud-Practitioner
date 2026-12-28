import type { Promo } from './types'

const inChile = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'long', timeZone: 'America/Santiago' })

/** Last day of the promotion, in Chile. `endsAt` is the first moment without it. */
export const lastDay = (promo: Promo) => inChile.format(Date.parse(promo.endsAt) - 1)

/** First day with the normal prices. */
export const nextDay = (promo: Promo) => inChile.format(Date.parse(promo.endsAt))

/** Courses that are not charged when buying that many together. It is only a guide for the text: the API sets the price. */
export const freeCourses = ({ buy, pay }: Promo, count: number) => Math.floor(count / buy) * (buy - pay)

/** Courses to add for the next free one, if there are enough left. */
export function toNextFree(promo: Promo, count: number, available: number): number | undefined {
  const missing = promo.buy - (count % promo.buy)
  return count + missing <= available ? missing : undefined
}
