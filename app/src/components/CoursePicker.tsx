import { useState } from 'react'
import { Link } from 'react-router-dom'
import { durationText, outlines, rhythmText } from '../courses/outlines'
import styles from './CoursePicker.module.css'
import demo from './Demo.module.css'
import Emblem from './Emblem'

/** The contents of each course at a glance, drawn as an answer sheet: one row per module and the mock exam at the end. */
export default function CoursePicker() {
  const [index, setIndex] = useState(0)
  const course = outlines[index]
  return (
    <section className={`sheet ${styles.sheet}`} aria-labelledby="ruta-titulo">
      <div className={demo.switch} role="group" aria-label="Curso">
        {outlines.map((o, i) => (
          <button key={o.courseId} type="button" aria-pressed={i === index} onClick={() => setIndex(i)}>
            {o.exam}
          </button>
        ))}
      </div>
      <div className={styles.heading}>
        <Emblem id={course.courseId} />
        <div>
          <h2 id="ruta-titulo">{course.title}</h2>
          {rhythmText(course) && (
            <p>
              <strong>{rhythmText(course)}</strong>
            </p>
          )}
          <p className="muted">{course.hours === undefined ? (course.studyTime ?? 'A tu ritmo') : `Duración estimada: ${durationText(course)}, a tu ritmo`}</p>
        </div>
      </div>
      <ol className={styles.modules}>
        {course.modules.map((m, i) => (
          <li key={m.title}>
            <span className={styles.bubble} aria-hidden="true">
              {i + 1}
            </span>
            <span className={styles.name}>{m.title}</span>
            <span className="muted">
              {m.lessons} {m.lessons === 1 ? 'clase' : 'clases'}
            </span>
          </li>
        ))}
        <li className={styles.exam}>
          <span className={styles.bubble} aria-hidden="true" />
          <strong className={styles.name}>Simulador del examen</strong>
          <strong>{course.mockExam.questions} preguntas</strong>
        </li>
      </ol>
      <Link className="btn btn-primary" to={`/cursos/${course.courseId}`}>
        Conocer el curso {course.exam}
      </Link>
    </section>
  )
}
