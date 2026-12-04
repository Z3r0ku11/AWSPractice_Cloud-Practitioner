import { loadBank, loadCatalogCounts, type LoadedBank } from '../services/bankService'
import type { CatalogCounts } from '../types/question'
import { usePromise, type Async } from './usePromise'

const banks = new Map<string, Promise<LoadedBank>>()
let counts: Promise<CatalogCounts> | null = null

function getBank(bankId: string): Promise<LoadedBank> {
  let p = banks.get(bankId)
  if (!p) {
    p = loadBank(bankId)
    p.catch(() => banks.delete(bankId)) // allow a retry after a failure
    banks.set(bankId, p)
  }
  return p
}

function getCounts(): Promise<CatalogCounts> {
  if (!counts) {
    counts = loadCatalogCounts()
    counts.catch(() => {
      counts = null
    })
  }
  return counts
}

/** Test helper: forget cached data files. */
export function clearDataCache(): void {
  banks.clear()
  counts = null
}

export function useBank(bankId: string | null): Async<LoadedBank> {
  return usePromise(bankId ? getBank(bankId) : null)
}

export function useCatalogCounts(): Async<CatalogCounts> {
  return usePromise(getCounts())
}
