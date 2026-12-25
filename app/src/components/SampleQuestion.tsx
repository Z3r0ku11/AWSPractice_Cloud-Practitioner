import { useState } from 'react'
import { Link } from 'react-router-dom'
import { sampleQuestions } from '../content/sampleQuestions'
import styles from './SampleQuestion.module.css'

/** One real question to answer on the home page, with its explanation. Nothing is saved. */
export default function SampleQuestion() {
  const [index, setIndex] = useState(0)
  const [chosen, setChosen] = useState<string | null>(null)
  const sample = sampleQuestions[index]

  return (
    <section className={`sheet ${styles.sheet}`} aria-labelledby="muestra-titulo">
      <div className={styles.top}>
        <h2 id="muestra-titulo">Responde una ahora</h2>
        <div className={styles.switch} role="group" aria-label="Examen de la pregunta">
          {sampleQuestions.map((q, i) => (
            <button
              key={q.questionId}
              type="button"
              aria-pressed={i === index}
              onClick={() => {
                setIndex(i)
                setChosen(null)
              }}
            >
              {q.label}
            </button>
          ))}
        </div>
      </div>
      <p id="muestra-enunciado" className={styles.question}>
        {sample.question}
      </p>
      <ul className={styles.options} role="group" aria-labelledby="muestra-enunciado">
        {sample.options.map((o) => {
          const right = chosen !== null && o.id === sample.correct
          const wrong = chosen === o.id && !right
          return (
            <li key={o.id} role="presentation">
              <button
                type="button"
                className={[styles.option, right ? styles.right : '', wrong ? styles.wrong : ''].join(' ')}
                aria-pressed={chosen === o.id}
                onClick={() => setChosen(chosen ?? o.id)}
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
              <strong>{chosen === sample.correct ? 'Acertaste.' : 'No era esa.'}</strong> {sample.why}
            </p>
            <Link className="btn btn-primary" to={`/practica?cert=${sample.certId}`}>
              Seguir con más preguntas
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}
