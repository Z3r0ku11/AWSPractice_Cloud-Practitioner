import { useSyncExternalStore } from 'react'

/** Session token of the courses API. Kept in sessionStorage: it ends with the tab and survives the trip to Webpay. */
const KEY = 'cph:v1:courses:token'
const listeners = new Set<() => void>()

export function getToken(): string | null {
  try {
    return sessionStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function setToken(token: string | null): void {
  try {
    if (token === null) sessionStorage.removeItem(KEY)
    else sessionStorage.setItem(KEY, token)
  } catch {
    // Storage blocked: the user simply stays signed out.
  }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useToken(): string | null {
  return useSyncExternalStore(subscribe, getToken)
}

/** Only internal routes are accepted as a return target, never another site. */
export function safeReturnPath(raw: string | null | undefined): string {
  return raw && /^\/(?![/\\])/.test(raw) ? raw : '/mi-espacio'
}
