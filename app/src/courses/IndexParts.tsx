import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { ItemKind } from './courseItems'
import styles from './CourseIndex.module.css'
import { minutesText } from './outlines'
import { LessonResources } from './Resources'
import type { CourseResource } from './types'

const KINDS: Record<ItemKind, { label: string; path: string }> = {
  reading: { label: 'Lectura', path: 'M5 2.5h7l4 4v11H5ZM12 2.5v4h4M8 10h5M8 13.5h5' },
  workshop: { label: 'Taller', path: 'm3 17 1-4L14 3l3 3L7 16ZM12 5l3 3' },
  quiz: { label: 'Cuestionario', path: 'm3 5 1.5 1.5L7 4M3 14l1.5 1.5L7 13M10 5.5h7M10 14.5h7' },
  exam: { label: 'Simulacro', path: 'M10 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM10 7.5V11l2.5 1.5M8 2h4' },
  case: { label: 'Caso práctico', path: 'M3 6.5h14V16H3ZM7 6.5V4h6v2.5M3 11h14' },
  exercise: { label: 'Ejercicio', path: 'M4 3h12v14H4ZM7 7h6M7 10h6M7 13h3' },
  practice: { label: 'Banco de preguntas', path: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM8 8a2 2 0 1 1 2.6 1.9c-.4.2-.6.5-.6.9v.4M10 13.6v.1' },
  review: { label: 'Repaso', path: 'M4 10a6 6 0 1 1 1.8 4.3M4 5.5V10h4.5' },
}

interface GroupProps {
  title: string
  /** What is counted, when it is not obvious. */
  unit?: string
  completed: number
  total: number
  minutes: number
  open: boolean
  children: ReactNode
}

export function Group({ title, unit, completed, total, minutes, open, children }: GroupProps) {
  return (
    <details className={styles.module} open={open}>
      <summary>
        <span className={styles.name}>{title}</span>
        <span className={styles.meta}>
          {completed} de {total}
          {unit && ` ${unit}`} · {minutesText(minutes)}
        </span>
        <span className={styles.track} aria-hidden="true">
          <span style={{ width: `${(100 * completed) / Math.max(total, 1)}%` }} />
        </span>
      </summary>
      <ul className={styles.items}>{children}</ul>
    </details>
  )
}

interface ItemProps {
  /** Missing: nothing to open. */
  to?: string
  number?: number
  title: string
  kind: ItemKind
  meta: string
  /** Null: nobody records it, so there is no box. */
  done: boolean | null
  /** For what the API does not record: the person ticks it. */
  onTick?: (done: boolean) => void
  current?: boolean
  courseId?: string
  resources?: readonly CourseResource[]
}

export function Item({ to, number, title, kind, meta, done, onTick, current = false, courseId = '', resources = [] }: ItemProps) {
  return (
    <li className={current ? styles.current : undefined}>
      {done === null ? (
        <span className={styles.noBox} />
      ) : onTick ? (
        <input
          type="checkbox"
          className={styles.tick}
          aria-label={`Hecho: ${title}`}
          checked={done}
          onChange={(e) => onTick(e.target.checked)}
        />
      ) : (
        <span role="img" aria-label={done ? 'Completada' : 'Pendiente'} className={done ? styles.checked : styles.box}>
          {done && (
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="m4.5 10.5 3.5 3.5 7.5-8" />
            </svg>
          )}
        </span>
      )}
      <div className={styles.text}>
        {to ? (
          <Link to={to} aria-current={current ? 'page' : undefined}>
            {number !== undefined && `${number}. `}
            {title}
          </Link>
        ) : (
          title
        )}
        <p className={styles.kind}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d={KINDS[kind].path} />
          </svg>
          <span className={kind === 'reading' ? 'visually-hidden' : undefined}>{KINDS[kind].label} · </span>
          {meta}
        </p>
      </div>
      {resources.length > 0 && <LessonResources courseId={courseId} lessonTitle={title} resources={resources} />}
    </li>
  )
}
