import type { BundleTier, CatalogResponse } from './types'

export const BUNDLES = '/paquetes'

export type BundleSale = NonNullable<CatalogResponse['bundles']>

/** Address of the page with those courses already chosen. */
export const bundlePath = (courseIds: readonly string[]) => (courseIds.length === 0 ? BUNDLES : `${BUNDLES}?cursos=${courseIds.join(',')}`)

/** Courses named in an address, once each and only those on sale. */
export const parseCourses = (raw: string | null, onSale: readonly string[]) => onSale.filter((id) => (raw ?? '').split(',').includes(id))

const byCount = (tiers: readonly BundleTier[]) => [...tiers].sort((a, b) => a.minCourses - b.minCourses)

/** Fewest courses that make a bundle. */
export const minCourses = (tiers: readonly BundleTier[]) => byCount(tiers)[0]?.minCourses ?? 2

/** Discount for that many courses. It is only a guide for the text: the API sets the price. */
export const discountFor = (tiers: readonly BundleTier[], count: number) => byCount(tiers).filter((t) => t.minCourses <= count).at(-1)?.discountPercent ?? 0

/** The next step of the scale, if it can still be reached. */
export function nextTier(tiers: readonly BundleTier[], count: number, available: number) {
  const next = byCount(tiers).find((t) => t.minCourses > count && t.minCourses <= available)
  return next && { missing: next.minCourses - count, discountPercent: next.discountPercent }
}

/** "CAPM, Scrum Master y PMP" */
export const listText = (names: readonly string[]) => new Intl.ListFormat('es', { type: 'conjunction' }).format(names)
