import { useCallback, useState } from 'react'
import { useToken } from '../courses/session'
import { loadBank, loadCatalogCounts, type LoadedBank } from '../services/bankService'
import type { CatalogCounts } from '../types/question'
import { usePromise, type Async } from './usePromise'

// Module-level caches. A settled promise (including a rejected one) stays cached, so
// re-renders, StrictMode double renders and several components share a single request.
// A failed load is only retried through an explicit retry().
const banks = new Map<string, Promise<LoadedBank>>()
let counts: Promise<CatalogCounts> | null = null

/** Banks are keyed by session + bank id + version: two versions, or two accounts, never share a cache entry. */
const bankKey = (token: string | null, bankId: string, version: string | null) =>
  `${token ?? ''}|${bankId}@${version ?? ''}`

function getBank(key: string, bankId: string, certId: string): Promise<LoadedBank> {
  let p = banks.get(key)
  if (!p) {
    p = loadBank(bankId, certId)
    // The consumer (usePromise) attaches its handlers after render; mark the rejection as handled meanwhile.
    p.catch(() => undefined)
    banks.set(key, p)
  }
  return p
}

function getCounts(): Promise<CatalogCounts> {
  if (!counts) counts = loadCatalogCounts()
  return counts
}

/** Test helper: forget cached data files. */
export function clearDataCache(): void {
  banks.clear()
  counts = null
}

export type Retryable<T> = Async<T> & { retry: () => void }

export function useBank(
  bankId: string | null,
  version: string | null = null,
  certId?: string,
): Retryable<LoadedBank> {
  const [, setAttempt] = useState(0)
  const token = useToken()
  const key = bankId ? bankKey(token, bankId, version) : ''
  const promise = bankId && certId ? getBank(key, bankId, certId) : null
  const retry = useCallback(() => {
    banks.delete(key)
    setAttempt((n) => n + 1)
  }, [key])
  return { ...usePromise(promise), retry }
}

export function useCatalogCounts(): Retryable<CatalogCounts> {
  const [, setAttempt] = useState(0)
  const promise = getCounts()
  const retry = useCallback(() => {
    counts = null
    setAttempt((n) => n + 1)
  }, [])
  return { ...usePromise(promise), retry }
}

/** ACTIVE questions of a certification; null while unknown or when there are none. */
export function useBankTotal(certId: string | undefined): number | null {
  const counts = useCatalogCounts()
  if (!certId || counts.status !== 'ready') return null
  return counts.data.certifications[certId]?.total || null
}
