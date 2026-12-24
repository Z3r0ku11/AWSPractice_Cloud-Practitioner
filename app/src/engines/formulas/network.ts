export interface Activity {
  id: string
  /** Duration in days. */
  duration: number
  predecessors: readonly string[]
}

export interface ScheduledActivity extends Activity {
  earlyStart: number
  earlyFinish: number
  lateStart: number
  lateFinish: number
  /** Total float = LS − ES. */
  float: number
  critical: boolean
}

export interface Schedule {
  activities: ScheduledActivity[]
  /** Project duration in days (length of the critical path). */
  duration: number
  /** Ids of the activities with zero float, in network order. */
  criticalPath: string[]
}

/**
 * Forward and backward pass (finish-to-start, no lags). Returns null for an empty network, an unknown
 * predecessor, a duplicated id, a negative duration or a dependency cycle.
 */
export function schedule(input: readonly Activity[]): Schedule | null {
  if (input.length === 0) return null
  const byId = new Map<string, Activity>()
  for (const a of input) {
    if (byId.has(a.id) || !Number.isFinite(a.duration) || a.duration < 0) return null
    byId.set(a.id, a)
  }
  for (const a of input) if (a.predecessors.some((p) => !byId.has(p) || p === a.id)) return null

  // Topological order (Kahn). A leftover node means a cycle.
  const remaining = new Map(input.map((a) => [a.id, new Set(a.predecessors)]))
  const order: Activity[] = []
  while (remaining.size > 0) {
    const ready = input.filter((a) => remaining.get(a.id)?.size === 0)
    if (ready.length === 0) return null
    for (const a of ready) {
      order.push(a)
      remaining.delete(a.id)
    }
    for (const deps of remaining.values()) for (const a of ready) deps.delete(a.id)
  }

  const es = new Map<string, number>()
  const ef = new Map<string, number>()
  for (const a of order) {
    const start = Math.max(0, ...a.predecessors.map((p) => ef.get(p) as number))
    es.set(a.id, start)
    ef.set(a.id, start + a.duration)
  }
  const duration = Math.max(...ef.values())

  const successors = new Map<string, string[]>(input.map((a) => [a.id, []]))
  for (const a of input) for (const p of a.predecessors) successors.get(p)?.push(a.id)
  const ls = new Map<string, number>()
  const lf = new Map<string, number>()
  for (const a of [...order].reverse()) {
    const succ = successors.get(a.id) ?? []
    const finish = succ.length === 0 ? duration : Math.min(...succ.map((s) => ls.get(s) as number))
    lf.set(a.id, finish)
    ls.set(a.id, finish - a.duration)
  }

  const activities = input.map<ScheduledActivity>((a) => {
    const float = (ls.get(a.id) as number) - (es.get(a.id) as number)
    return {
      ...a,
      earlyStart: es.get(a.id) as number,
      earlyFinish: ef.get(a.id) as number,
      lateStart: ls.get(a.id) as number,
      lateFinish: lf.get(a.id) as number,
      float,
      critical: float === 0,
    }
  })
  return { activities, duration, criticalPath: activities.filter((a) => a.critical).map((a) => a.id) }
}
