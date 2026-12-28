import type { CatalogResponse } from './types'
import type { ApiState } from './useApi'

/** Questions that a purchase of the practice tests gives today, when the API sells only a part of the bank. */
export const limitedCount = (catalog: ApiState<CatalogResponse>, certId: string): number | undefined =>
  catalog.status === 'ready' ? catalog.data.practice?.find((p) => p.certificationId === certId)?.questionCount : undefined

/** The number to announce before paying. null: not known, and then the page does not say one. */
export function soldCount(catalog: ApiState<CatalogResponse>, certId: string, bank: number | null): number | null {
  if (catalog.status === 'idle') return bank
  if (catalog.status !== 'ready') return null
  return limitedCount(catalog, certId) ?? (catalog.data.promo ? null : bank)
}
