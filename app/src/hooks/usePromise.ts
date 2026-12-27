import { useEffect, useState } from 'react'

export type Async<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error'; message: string }

type Settled<T> = { status: 'ready'; data: T } | { status: 'error'; message: string }

/** Tracks a promise. Pass a stable promise (cached per key) or null for "nothing to load". */
export function usePromise<T>(promise: Promise<T> | null): Async<T> {
  const [settled, setSettled] = useState<{ promise: Promise<T>; result: Settled<T> } | null>(null)

  useEffect(() => {
    if (!promise) return
    let active = true
    promise.then(
      (data) => {
        if (active) setSettled({ promise, result: { status: 'ready', data } })
      },
      (error: unknown) => {
        if (active) {
          const message = error instanceof Error ? error.message : 'Error desconocido'
          setSettled({ promise, result: { status: 'error', message } })
        }
      },
    )
    return () => {
      active = false
    }
  }, [promise])

  if (!promise) return { status: 'idle' }
  if (!settled || settled.promise !== promise) return { status: 'loading' }
  return settled.result
}
