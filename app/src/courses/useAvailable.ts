import { useAccess } from './access'
import { outlineOf } from './outlines'
import type { CatalogResponse } from './types'

/** Courses on sale that this person does not have. */
export function useAvailable(catalog: CatalogResponse): string[] {
  const access = useAccess()
  const owned = access.status === 'ready' ? access.courses.map((c) => c.courseId) : []
  return catalog.courses.filter((c) => c.product?.active && outlineOf(c.courseId) && !owned.includes(c.courseId)).map((c) => c.courseId)
}
