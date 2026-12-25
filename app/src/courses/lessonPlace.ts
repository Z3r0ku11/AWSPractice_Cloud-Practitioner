/** The step where a lesson was left, kept in this browser. */
const keyOf = (courseId: string, lessonId: string) => `cph:v1:${courseId}:paso-${lessonId}`

/** The saved step, or 0. A lesson that was rewritten with another number of steps starts again. */
export function readPlace(courseId: string, lessonId: string, total: number): number {
  try {
    const [step, savedTotal] = (localStorage.getItem(keyOf(courseId, lessonId)) ?? '').split('/').map(Number)
    return savedTotal === total && Number.isInteger(step) && step > 0 && step < total ? step : 0
  } catch {
    return 0
  }
}

/** Step 0 clears the place. */
export function savePlace(courseId: string, lessonId: string, step: number, total: number): void {
  try {
    if (step > 0) localStorage.setItem(keyOf(courseId, lessonId), `${step}/${total}`)
    else localStorage.removeItem(keyOf(courseId, lessonId))
  } catch {
    // Without storage the lesson still works; it only opens from the start.
  }
}
