import { useMemo, type ReactNode } from 'react'
import { AccessContext, type Access } from './access'
import { coursesConfig } from './config'
import { useToken } from './session'
import type { AccessResponse } from './types'
import { useApi } from './useApi'

export default function AccessProvider({ children }: { children: ReactNode }) {
  const token = useToken()
  const connected = coursesConfig.apiUrl !== null
  const state = useApi<AccessResponse>(connected && token ? '/api/me/access' : null)
  const { status, retry } = state
  const data = state.status === 'ready' ? state.data : null
  const error = state.status === 'error' ? state.error : null

  const access = useMemo<Access>(() => {
    if (!connected) return { status: 'closed' }
    if (!token || status === 'idle') return { status: 'signed-out' }
    if (error) return { status: 'error', error, retry }
    if (!data) return { status: 'loading' }
    return {
      status: 'ready',
      courses: data.courses,
      practice: data.practice.map((p) => p.certificationId),
      practiceUntil: Object.fromEntries(
        [...(data.expiredPractice ?? []), ...data.practice].flatMap((p) => (p.expiresAt ? [[p.certificationId, p.expiresAt]] : [])),
      ),
      refresh: retry,
    }
  }, [connected, token, status, data, error, retry])

  return <AccessContext value={access}>{children}</AccessContext>
}
