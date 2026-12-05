import { useCallback, useState } from 'react'
import { loadBank, loadCatalogCounts, type LoadedBank } from '../services/bankService'
import type { CatalogCounts } from '../types/question'
import { usePromise, type Async } from './usePromise'

// Module-level caches. A settled promise (including a rejected one) stays cached, so
// re-renders, StrictMode double renders and several components share a single request.
// A failed load is only retried through an explicit retry().
const banks = new Map<string, Promise<LoadedBank>>()
let counts: Promise<CatalogCounts> | null = null

function getBank(bankId: string): Promise<LoadedBank> {
  let p = banks.get(bankId)
  if (!p) {
    p = loadBank(bankId)
    banks.set(bankId, p)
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

export function useBank(bankId: string | null): Retryable<LoadedBank> {
  const [, setAttempt] = useState(0)
  const promise = bankId ? getBank(bankId) : null
  const retry = useCallback(() => {
    if (bankId) banks.delete(bankId)
    setAttempt((n) => n + 1)
  }, [bankId])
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
