import { useState } from 'react'
import { Link } from 'react-router-dom'
import { demoFor } from '../content/demoQuestions'
import { outlineOf } from '../courses/outlines'
import styles from './Demo.module.css'

export interface DemoOffer {
  /** Course id or certification id. */
  id: string
  label: string
  /** Page to continue on when the demo ends. Leave it out when the demo is already on that page. */
  next?: { to: string; label: string }
}

/** The free demo: three questions with their explanation. Nothing is saved. */
export default function Demo({ offers, title }: { offers: readonly DemoOffer[]; title: string }) {
  const [index, setIndex] = useState(0)
  const offer = offers[index]
  return (
    <section id="demo" tabIndex={-1} className={`sheet card ${styles.sheet}`} aria-labelledby="demo-titulo">
      <div className={styles.top}>
        <h2 id="demo-titulo">{title}</h2>
        {offers.length > 1 && (
          <div className={styles.switch} role="group" aria-label="Tema de la demo">
            {offers.map((o, i) => (
              <button key={o.id} type="button" aria-pressed={i === index} onClick={() => setIndex(i)}>
                {o.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <Run key={offer.id} offer={offer} />
    </section>
  )
}

function Run({ offer }: { offer: DemoOffer }) {
  const questions = demoFor(offer.id)
  const [answers, setAnswers] = useState<readonly string[]>([])
  const [step, setStep] = useState(0)
  if (step >= questions.length) {
    const hits = questions.filter((q, i) => answers[i] === q.correct).length
    return (
      <div role="status">
        <p className={styles.question}>
          Acertaste {hits} de {questions.length}.
        </p>
        <p>
          {outlineOf(offer.id)?.ownFinal
            ? 'Así son las preguntas del curso: situaciones de trabajo, siempre con su explicación.'
            : 'Así son las preguntas del simulador: originales, al estilo del examen y siempre con su explicación.'}
        </p>
        <div className="row">
          {offer.next && (
            <Link className="btn btn-primary" to={offer.next.to}>
              {offer.next.label}
            </Link>
          )}
          <button
            type="button"
            className="btn"
            onClick={() => {
              setAnswers([])
              setStep(0)
            }}
          >
            Repetir la demo
          </button>
        </div>
      </div>
    )
  }

  const current = questions[step]
  const chosen = answers[step] ?? null
  return (
    <>
      <p className="muted">
        Pregunta {step + 1} de {questions.length}
      </p>
      <p id="demo-enunciado" className={styles.question}>
        {current.question}
      </p>
      <ul className={styles.options} role="group" aria-labelledby="demo-enunciado">
        {current.options.map((o) => {
          const right = chosen !== null && o.id === current.correct
          const wrong = chosen === o.id && !right
          return (
            <li key={o.id} role="presentation">
              <button
                type="button"
                className={[styles.option, right ? styles.right : '', wrong ? styles.wrong : ''].join(' ')}
                aria-pressed={chosen === o.id}
                onClick={() => {
                  if (chosen === null) setAnswers([...answers, o.id])
                }}
              >
                <span className={styles.bubble} aria-hidden="true">
                  {o.id}
                </span>
                <span className={styles.text}>{o.text}</span>
                {right && <strong>Correcta</strong>}
                {wrong && <strong>Tu respuesta</strong>}
              </button>
            </li>
          )
        })}
      </ul>
      <div role="status">
        {chosen !== null && (
          <div className={styles.feedback}>
            <p>
              <strong>{chosen === current.correct ? 'Acertaste.' : 'No era esa.'}</strong> {current.why}
            </p>
            <button type="button" className="btn btn-primary" onClick={() => setStep(step + 1)}>
              {step + 1 < questions.length ? 'Siguiente pregunta' : 'Ver mi resultado'}
            </button>
          </div>
        )}
      </div>
    </>
  )
}
