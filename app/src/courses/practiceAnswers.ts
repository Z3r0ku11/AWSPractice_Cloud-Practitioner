/** Answers of a practice block, by question. Kept in this browser: practice is not graded. */
export type SavedAnswers = Record<string, string[]>

const keyOf = (courseId: string, blockId: string) => `cph:v1:${courseId}:practica-${blockId}`

export function readAnswers(courseId: string, blockId: string): SavedAnswers {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(keyOf(courseId, blockId)) ?? '{}')
    if (typeof saved !== 'object' || saved === null) return {}
    return Object.fromEntries(
      Object.entries(saved).filter((e): e is [string, string[]] => Array.isArray(e[1]) && e[1].every((id) => typeof id === 'string')),
    )
  } catch {
    return {}
  }
}

export function saveAnswers(courseId: string, blockId: string, answers: SavedAnswers): void {
  try {
    localStorage.setItem(keyOf(courseId, blockId), JSON.stringify(answers))
  } catch {
    // Without storage the practice still works; it only starts over on the next visit.
  }
}
