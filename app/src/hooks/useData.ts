import { useCallback, useState } from 'react'
import { loadBank, loadCatalogCounts, type LoadedBank } from '../services/bankService'
import type { CatalogCounts } from '../types/question'
import { usePromise, type Async } from './usePromise'

// Module-level caches. A settled promise (including a rejected one) stays cached, so
// re-renders, StrictMode double renders and several components share a single request.
// A failed load is only retried through an explicit retry().
const banks = new Map<string, Promise<LoadedBank>>()
let counts: Promise<CatalogCounts> | null = null

/** Banks are keyed by bank id + version, so two versions of a bank never share a cache entry. */
const bankKey = (bankId: string, version: string | null) => `${bankId}@${version ?? ''}`

function getBank(bankId: string, version: string | null, certId?: string): Promise<LoadedBank> {
  const key = bankKey(bankId, version)
  let p = banks.get(key)
  if (!p) {
    p = loadBank(bankId, undefined, certId)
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
  const promise = bankId ? getBank(bankId, version, certId) : null
  const retry = useCallback(() => {
    if (bankId) banks.delete(bankKey(bankId, version))
    setAttempt((n) => n + 1)
  }, [bankId, version])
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
