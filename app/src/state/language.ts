import { useSyncExternalStore } from 'react'
import { loadLanguage, saveLanguage } from '../services/storage'
import type { Language } from '../services/localeService'

// Shared preference (one value for every page). Persisted under cph:v1:global:language.
let current: Language | null = null
const listeners = new Set<() => void>()

export const getLanguage = (): Language => (current ??= loadLanguage())
export function setLanguage(language: Language): void {
  current = language
  saveLanguage(language)
  listeners.forEach((l) => l())
}
function subscribe(l: () => void): () => void {
  listeners.add(l)
  return () => listeners.delete(l)
}
export const useLanguagePreference = (): Language => useSyncExternalStore(subscribe, getLanguage)
