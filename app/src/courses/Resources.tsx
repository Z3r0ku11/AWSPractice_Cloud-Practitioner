import { useId, useState } from 'react'
import { requestBlob } from './http'
import styles from './CourseIndex.module.css'
import type { CourseResource } from './types'

function useDownload(courseId: string) {
  const [error, setError] = useState<string | null>(null)
  const download = async ({ resourceId, title, format }: CourseResource) => {
    setError(null)
    try {
      const blob = await requestBlob(
        `/api/campus/courses/${encodeURIComponent(courseId)}/resources/${encodeURIComponent(resourceId)}`,
      )
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${title}.${format.toLowerCase()}`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo descargar el material.')
    }
  }
  return { error, download }
}

export function ResourceList({ courseId, resources }: { courseId: string; resources: readonly CourseResource[] }) {
  const { error, download } = useDownload(courseId)
  return (
    <>
      <ul className={styles.files}>
        {resources.map((r) => (
          <li key={r.resourceId}>
            <button type="button" className={styles.file} onClick={() => download(r)}>
              <span className="visually-hidden">Descargar </span>
              {r.title} <span className="muted">({r.format})</span>
            </button>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="notice notice-bad">
          {error}
        </p>
      )}
    </>
  )
}

/** The button of a class with support material. */
export function LessonResources({
  courseId,
  lessonTitle,
  resources,
}: {
  courseId: string
  lessonTitle: string
  resources: readonly CourseResource[]
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <div className={styles.resources}>
      <button type="button" className={styles.toggle} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M2 16V4h5l2 2.5h7V9M2 16l3-7h14l-3 7Z" />
        </svg>
        Recursos<span className="visually-hidden"> de {lessonTitle}</span>
        <svg viewBox="0 0 20 20" aria-hidden="true" className={open ? styles.up : undefined}>
          <path d="m5 8 5 5 5-5" />
        </svg>
      </button>
      <div id={id} hidden={!open}>
        <ResourceList courseId={courseId} resources={resources} />
      </div>
    </div>
  )
}
