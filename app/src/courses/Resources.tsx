import { useId, useState } from 'react'
import styles from './CourseIndex.module.css'
import type { CourseResource } from './types'
import { useDownload } from './useDownload'

export function ResourceList({ courseId, resources }: { courseId: string; resources: readonly CourseResource[] }) {
  const { error, download } = useDownload()
  const save = ({ resourceId, downloadName }: CourseResource) =>
    download(`/api/campus/courses/${encodeURIComponent(courseId)}/resources/${encodeURIComponent(resourceId)}`, downloadName)
  return (
    <>
      <ul className={styles.files}>
        {resources.map((r) => (
          <li key={r.resourceId}>
            <button type="button" className={styles.file} onClick={() => save(r)}>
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
