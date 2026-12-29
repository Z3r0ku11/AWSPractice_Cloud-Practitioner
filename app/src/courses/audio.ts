import { createContext } from 'react'
import type { LessonAudio } from './types'

/** Narrations of the class on screen, and the folder of the API that gives them. They are paid content, like the figures. */
export const LessonAudios = createContext<{ folder: string; items: readonly LessonAudio[] } | null>(null)

export const courseAudio = (courseId: string) => `/api/campus/courses/${encodeURIComponent(courseId)}/audio`

/** "2 min 28 s" */
export function audioLength(seconds: number): string {
  const total = Math.round(seconds)
  const min = Math.floor(total / 60)
  const rest = total % 60
  return [min > 0 && `${min} min`, (rest > 0 || min === 0) && `${rest} s`].filter(Boolean).join(' ')
}
