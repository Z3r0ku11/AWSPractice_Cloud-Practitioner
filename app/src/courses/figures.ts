import { createContext } from 'react'

/** Folder of the API with the figures of the text on screen. Figures are paid content, so they never ship with the site. */
export const FigureFolder = createContext<string | null>(null)

export const courseFigures = (courseId: string) => `/api/campus/courses/${encodeURIComponent(courseId)}/figures`

/** The figures of the sample class, open to everyone. */
export const sampleFigures = (courseId: string) => `/api/courses/${encodeURIComponent(courseId)}/figures`

const TYPES: Record<string, string> = { svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' }

/** `figuras/clase-05-figura-1.svg` as the lessons write it. Any other address is not a figure of the course. */
export function figureFile(src: string | undefined): { name: string; type: string } | null {
  const match = /^figuras\/([\w-]+\.(svg|png|jpg|webp))$/.exec(src ?? '')
  return match && { name: match[1], type: TYPES[match[2]] }
}
