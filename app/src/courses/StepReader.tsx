import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { courseAudio, LessonAudios } from './audio'
import { courseFigures, FigureFolder } from './figures'
import { readPlace, savePlace } from './lessonPlace'
import { lessonScreens } from './lessonSteps'
import styles from './LessonPage.module.css'
import LessonText from './LessonText'
import type { LessonAudio } from './types'

interface Props {
  courseId: string
  /** The class or block: the step where it was left is saved with it. */
  id: string
  body: string
  audio?: readonly LessonAudio[]
  /** Always mounted, below the steps. */
  children: (isLast: boolean) => ReactNode
}

/** A text of the course: a full class one topic per screen, a short one step by step. */
export default function StepReader({ courseId, id, body, audio, children }: Props) {
  const audios = useMemo(() => (audio?.length ? { folder: courseAudio(courseId), items: audio } : null), [courseId, audio])
  const { screens, byTopic } = lessonScreens(body)
  const total = screens.length
  const [resumedAt] = useState(() => readPlace(courseId, id, total))
  const [step, setStep] = useState(resumedAt)
  const [moved, setMoved] = useState(false)
  const isLast = step === total - 1
  const top = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLElement>(null)

  // The new step is read from its start, by eye and by screen reader.
  useEffect(() => {
    if (!moved) return
    top.current?.scrollIntoView({ block: 'start' })
    content.current?.focus({ preventScroll: true })
  }, [moved, step])

  const go = (to: number) => {
    setMoved(true)
    setStep(to)
    savePlace(courseId, id, to, total)
  }
  const place = `${byTopic ? 'Tema' : 'Paso'} ${step + 1} de ${total}`

  return (
    <>
      {total > 1 && (
        <div ref={top} className={styles.progress}>
          <div className={styles.track} aria-hidden="true">
            {screens.map((_, i) => (
              <span key={i} className={i <= step ? styles.done : undefined} />
            ))}
          </div>
          <p>
            {place}
            {!moved && resumedAt > 0 && <span className="muted">. Seguimos donde quedaste.</span>}
          </p>
          {byTopic && (
            <details key={step} className={styles.topics} open={step === 0}>
              <summary>Temas de la clase</summary>
              <ol>
                {screens.map((s, i) => (
                  <li key={i}>
                    <button type="button" aria-current={i === step ? 'step' : undefined} onClick={() => go(i)}>
                      {s.title}
                    </button>
                  </li>
                ))}
              </ol>
            </details>
          )}
        </div>
      )}
      <section ref={content} tabIndex={-1} aria-label={place} className={`card ${styles.step}`}>
        <FigureFolder value={courseFigures(courseId)}>
          <LessonAudios value={audios}>
            <LessonText key={step} parts={screens[step].parts} />
          </LessonAudios>
        </FigureFolder>
      </section>
      {total > 1 && (
        <div className={styles.controls}>
          {step > 0 && (
            <button type="button" className="btn" onClick={() => go(step - 1)}>
              Atrás
            </button>
          )}
          {!isLast && (
            <button type="button" className={`btn btn-primary ${styles.forward}`} onClick={() => go(step + 1)}>
              {byTopic ? 'Siguiente tema' : 'Seguir'}
            </button>
          )}
        </div>
      )}
      {children(isLast)}
    </>
  )
}
