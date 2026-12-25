import { useEffect, useRef, useState } from 'react'
import { request } from './http'
import type { ActivityResponse } from './types'

const REPORT_EVERY_MS = 20_000

/**
 * Reports reading time while the tab is visible, and whether the end of the lesson was reached. The API decides
 * when the lesson is completed. `secondsSpent` is the time since the previous report.
 */
export function useLessonActivity(path: string, alreadyDone: boolean, atEnd: boolean) {
  const [reported, setReported] = useState(false)
  const [failed, setFailed] = useState(false)
  const [missing, setMissing] = useState<number | null>(null)
  const reachedEnd = useRef(false)
  const reportNow = useRef<() => void>(() => undefined)
  const completed = alreadyDone || reported

  useEffect(() => {
    if (completed) return
    let pendingMs = 0
    let visibleSince = document.hidden ? null : performance.now()
    let sending = false
    let endSent = false
    let active = true
    let due: number | undefined

    const collect = () => {
      const now = performance.now()
      if (visibleSince !== null) pendingMs += now - visibleSince
      visibleSince = document.hidden ? null : now
    }
    const report = async () => {
      collect()
      const ending = reachedEnd.current && !endSent
      // The API accepts from one second to one hour per report. Reaching the end is told at once: the second is
      // borrowed from the next report.
      const secondsSpent = Math.min(3600, Math.max(ending ? 1 : 0, Math.floor(pendingMs / 1000)))
      if (sending || secondsSpent < 1) return
      sending = true
      pendingMs -= secondsSpent * 1000
      let delivered = false
      try {
        const result = await request<ActivityResponse>(path, {
          method: 'POST',
          body: { secondsSpent, reachedEnd: reachedEnd.current },
        })
        delivered = true
        if (ending) endSent = true
        if (active) {
          setFailed(false)
          if (result.completed) setReported(true)
          else if (result.requiredSeconds !== undefined && result.secondsSpent !== undefined) {
            const left = Math.max(0, Math.ceil(result.requiredSeconds - result.secondsSpent))
            setMissing(left)
            // Completes on time instead of waiting for the next regular report.
            window.clearTimeout(due)
            if (reachedEnd.current && left * 1000 < REPORT_EVERY_MS) {
              due = window.setTimeout(() => void report(), (left + 1) * 1000)
            }
          }
        }
      } catch {
        pendingMs += secondsSpent * 1000
        if (active) setFailed(true)
      } finally {
        sending = false
        if (delivered && reachedEnd.current && !endSent) void report()
      }
    }

    reportNow.current = () => void report()
    const timer = window.setInterval(() => void report(), REPORT_EVERY_MS)
    const onVisibility = () => void (document.hidden ? report() : collect())
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      active = false
      window.clearInterval(timer)
      window.clearTimeout(due)
      document.removeEventListener('visibilitychange', onVisibility)
      void report()
    }
  }, [path, completed])

  useEffect(() => {
    if (!atEnd) return
    reachedEnd.current = true
    reportNow.current()
  }, [atEnd])

  return { completed, failed: failed && !completed, missingSeconds: missing }
}
