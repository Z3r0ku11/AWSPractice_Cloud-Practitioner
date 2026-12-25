import { useEffect, useRef, useState, type ReactNode } from 'react'
import { readPlace, savePlace } from './lessonPlace'
import { lessonSteps } from './lessonSteps'
import styles from './LessonPage.module.css'
import Markdown from './Markdown'

interface Props {
  courseId: string
  /** The class or block: the step where it was left is saved with it. */
  id: string
  body: string
  /** Always mounted, below the steps. */
  children: (isLast: boolean) => ReactNode
}

/** A text of the course, one short step per screen. */
export default function StepReader({ courseId, id, body, children }: Props) {
  const steps = lessonSteps(body)
  const total = steps.length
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

  return (
    <>
      {total > 1 && (
        <div ref={top} className={styles.progress}>
          <div className={styles.track} aria-hidden="true">
            {steps.map((_, i) => (
              <span key={i} className={i <= step ? styles.done : undefined} />
            ))}
          </div>
          <p>
            Paso {step + 1} de {total}
            {!moved && resumedAt > 0 && <span className="muted">. Seguimos donde quedaste.</span>}
          </p>
        </div>
      )}
      <section ref={content} tabIndex={-1} aria-label={`Paso ${step + 1} de ${total}`} className={`card ${styles.step}`}>
        <Markdown text={steps[step]} />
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
              Seguir
            </button>
          )}
        </div>
      )}
      {children(isLast)}
    </>
  )
}
