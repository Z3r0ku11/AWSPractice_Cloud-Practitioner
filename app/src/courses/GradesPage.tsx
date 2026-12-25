import { Link } from 'react-router-dom'
import styles from './courses.module.css'
import { formatDate, formatRatio } from './format'
import type { GradesResponse } from './types'
import { ErrorNotice, RequireSession } from './ui'
import { useApi } from './useApi'

export function Calificaciones() {
  return (
    <RequireSession title="Mis calificaciones">
      <Grades />
    </RequireSession>
  )
}

/** Submitted quizzes and mock exams, grouped by course and newest first, as the API sends them. */
function Grades() {
  const state = useApi<GradesResponse>('/api/me/grades')
  const grades = state.status === 'ready' ? state.data.grades : []
  const courses = [...new Map(grades.map((g) => [g.courseId, g.courseTitle]))]
  return (
    <div className="stack">
      <h1>Mis calificaciones</h1>
      <p className="lead">Tus cuestionarios y simuladores entregados en los cursos.</p>
      {state.status === 'loading' && <p role="status">Cargando tus calificaciones…</p>}
      {state.status === 'error' && <ErrorNotice error={state.error} onRetry={state.retry} />}
      {state.status === 'ready' && grades.length === 0 && (
        <>
          <p>Todavía no has entregado un cuestionario ni un simulador.</p>
          <Link className="btn btn-primary" to="/campus">
            Ir a mis cursos
          </Link>
        </>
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
    </div>
  )
}
