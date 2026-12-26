import { createContext, useContext } from 'react'
import type { ApiError } from './http'

/** What the signed-in person has bought and is still valid. It only decides what to show: the API protects the content. */
export type Access =
  | { status: 'closed' }
  | { status: 'signed-out' }
  | { status: 'loading' }
  | { status: 'error'; error: ApiError; retry: () => void }
  | {
      status: 'ready'
      courses: readonly { courseId: string; title: string }[]
      /** Certifications whose practice tests are open. */
      practice: readonly string[]
      /** Last day of the tests of a certification, open or over. */
      practiceUntil: Readonly<Record<string, string>>
      refresh: () => void
    }

/** null outside the provider (isolated components in tests): nothing is filtered. */
export const AccessContext = createContext<Access | null>(null)

const CLOSED: Access = { status: 'closed' }

export const useAccess = (): Access => useContext(AccessContext) ?? CLOSED

const NONE: readonly string[] = []

/** Certifications to show in the study pages; null means no filter. */
export function usePracticeFilter(): readonly string[] | null {
  const access = useContext(AccessContext)
  if (access === null) return null
  return access.status === 'ready' ? access.practice : NONE
}
