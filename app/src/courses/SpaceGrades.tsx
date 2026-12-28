import { Link } from 'react-router-dom'
import styles from './courses.module.css'
import { formatDate, formatRatio } from './format'
import space from './MySpace.module.css'
import { toReview, weakTopics, type SpaceData } from './spaceData'
import { ErrorNotice } from './ui'

/** What to go over again, and every submitted quiz and mock exam: by course and newest first, as the API sends them. */
export function Grades({ grades: state }: Pick<SpaceData, 'grades'>) {
  if (state.status === 'error') return <ErrorNotice error={state.error} onRetry={state.retry} />
  if (state.status !== 'ready') return <p role="status">Cargando tus calificaciones…</p>
  const { grades } = state.data
  if (grades.length === 0) return <p>Aquí verás tus cuestionarios y evaluaciones cuando entregues el primero.</p>
  const topics = weakTopics(grades)
  const review = toReview(grades)
  const courses = [...new Map(grades.map((g) => [g.courseId, g.courseTitle]))]
  return (
    <>
      {topics.length + review.length > 0 && (
        <div className={`card ${space.review}`}>
          {topics.length > 0 && (
            <div>
              <h2>Temas para reforzar</h2>
              <ul className={space.weak}>
                {topics.map((t) => (
                  <li key={`${t.courseId}|${t.topic}`}>
                    <span>{t.topic}</span> <strong>{formatRatio(t.correct / t.total)}</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {review.length > 0 && (
            <div>
              <h2>Evaluaciones por repetir</h2>
              <ul className={space.weak}>
                {review.map((g) => (
                  <li key={g.assessmentId}>
                    <Link to={`/campus/${g.courseId}/evaluacion/${g.assessmentId}`}>{g.title}</Link> <strong>{formatRatio(g.score)}</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
      {courses.map(([courseId, title]) => (
        <section key={courseId} aria-labelledby={`notas-${courseId}`}>
          <h2 id={`notas-${courseId}`}>{title}</h2>
          <div className="table-wrap" tabIndex={0} role="region" aria-label="Tabla de calificaciones">
            <table>
              <thead>
                <tr>
                  <th scope="col">Evaluación</th>
                  <th scope="col">Fecha</th>
                  <th scope="col">Resultado</th>
                  <th scope="col">Mínimo</th>
                  <th scope="col">Estado</th>
                </tr>
              </thead>
              <tbody>
                {grades
                  .filter((g) => g.courseId === courseId)
                  .map((g) => (
                    <tr key={g.attemptId}>
                      <td>{g.title}</td>
                      <td>{formatDate(g.submittedAt)}</td>
                      <td>
                        <strong>{formatRatio(g.score)}</strong>
                      </td>
                      <td>{formatRatio(g.passingScore)}</td>
                      <td>
                        <span className={g.passed ? 'badge badge-ok' : 'badge badge-warn'}>
                          {g.passed ? 'Aprobado' : 'Por mejorar'}
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      <p className={`muted ${styles.small}`}>
        Son porcentajes de aciertos en este curso, no puntuaciones oficiales de una certificación.
      </p>
    </>
  )
}
