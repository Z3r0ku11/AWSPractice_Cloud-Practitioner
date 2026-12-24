import { useCallback, useEffect, useState } from 'react'
import { ApiError, request } from './http'
import { useToken } from './session'

export type ApiState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error'; error: ApiError }

const toApiError = (e: unknown) => (e instanceof ApiError ? e : new ApiError(0, 'UNKNOWN', 'Ocurrió un error inesperado.'))

/** GET a resource of the courses API. Pass null for "nothing to load". Reloads when the session changes. */
export function useApi<T>(path: string | null): ApiState<T> & { retry: () => void } {
  const token = useToken()
  const [attempt, setAttempt] = useState(0)
  const [settled, setSettled] = useState<{ key: string; result: ApiState<T> } | null>(null)
  const key = `${attempt}|${token ?? ''}|${path ?? ''}`

  useEffect(() => {
    if (path === null) return
    let active = true
    request<T>(path).then(
      (data) => active && setSettled({ key, result: { status: 'ready', data } }),
      (e: unknown) => active && setSettled({ key, result: { status: 'error', error: toApiError(e) } }),
    )
    return () => {
      active = false
    }
  }, [path, key])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  if (path === null) return { status: 'idle', retry }
  return { ...(settled?.key === key ? settled.result : { status: 'loading' as const }), retry }
}
