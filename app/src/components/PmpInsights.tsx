import type { CertificationConfig } from '../certifications'
import {
  computeApproachMetrics,
  computeEcoCoverage,
  computeTaskMetrics,
  knowledgeGaps,
  GAP_THRESHOLD,
  type ApproachKey,
  type StatsMap,
} from '../engines/analytics'
import { formatPercent, NO_DATA, PERCENT_DISCLAIMER } from '../lib/format'
import type { Question } from '../types/question'

const APPROACH_LABEL: Record<ApproachKey, string> = {
  predictive: 'Predictivo',
  adaptive: 'Adaptativo',
  hybrid: 'Híbrido',
  none: 'Sin enfoque indicado',
}

interface Props {
  cert: CertificationConfig
  questions: readonly Question[]
  stats: StatsMap
}

/**
 * Sections shown only when the bank carries the data: performance by development approach, and, for
 * certifications with an ECO outline (PMP), task/enabler coverage and knowledge gaps.
 */
export default function PmpInsights({ cert, questions, stats }: Props) {
  const approaches = computeApproachMetrics(questions, stats).filter((a) => a.approach !== 'none')
  const hasApproach = approaches.some((a) => a.metrics.total > 0)
  const tasks = cert.ecoTasks
  if (!hasApproach && !tasks) return null

  const taskMetrics = tasks ? computeTaskMetrics(questions, stats, tasks) : []
  const coverage = tasks ? computeEcoCoverage(questions, stats, tasks) : null
  const gaps = knowledgeGaps(taskMetrics, GAP_THRESHOLD, 5)

  return (
    <>
      {hasApproach && (
        <section aria-labelledby="enfoques">
          <h2 id="enfoques">Rendimiento por enfoque</h2>
          <div className="table-wrap">
            <table>
              <caption className="visually-hidden">Rendimiento por enfoque de desarrollo</caption>
              <thead>
                <tr>
                  <th scope="col">Enfoque</th>
                  <th scope="col">Preguntas</th>
                  <th scope="col">Cobertura</th>
                  <th scope="col">Porcentaje de aciertos</th>
                </tr>
              </thead>
              <tbody>
                {approaches.map((a) => (
                  <tr key={a.approach}>
                    <th scope="row">{APPROACH_LABEL[a.approach]}</th>
                    <td>{a.metrics.total}</td>
                    <td>{formatPercent(a.metrics.coverage)}</td>
                    <td>{formatPercent(a.metrics.performance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted">Los porcentajes son un {PERCENT_DISCLAIMER}.</p>
        </section>
      )}

      {tasks && coverage && (
        <section aria-labelledby="matriz-eco">
          <h2 id="matriz-eco">Cobertura de la matriz ECO</h2>
          <ul>
            <li>
              Tareas con preguntas en el banco: {coverage.tasks.withQuestions} de {coverage.tasks.total} (
              {formatPercent(coverage.taskBankCoverage)}).
            </li>
            <li>
              Facilitadores con preguntas en el banco: {coverage.enablers.withQuestions} de {coverage.enablers.total} (
              {formatPercent(coverage.enablerBankCoverage)}).
            </li>
            <li>
              Tareas practicadas por ti:{' '}
              {coverage.taskAnsweredCoverage === null
                ? NO_DATA
                : `${coverage.tasks.answered} de ${coverage.tasks.total} (${formatPercent(coverage.taskAnsweredCoverage)})`}
              .
            </li>
            <li>
              Facilitadores practicados por ti:{' '}
              {coverage.enablerAnsweredCoverage === null
                ? NO_DATA
                : `${coverage.enablers.answered} de ${coverage.enablers.total} (${formatPercent(coverage.enablerAnsweredCoverage)})`}
              .
            </li>
          </ul>

          <h3>Lagunas de conocimiento</h3>
          {gaps.weak.length === 0 && gaps.unexplored.length === 0 && gaps.withoutQuestions.length === 0 ? (
            <p>No se detectan lagunas con los datos actuales.</p>
          ) : (
            <ul>
              {gaps.weak.map((t) => (
                <li key={t.taskId}>
                  Refuerza «{t.title}»: {formatPercent(t.metrics.performance)} de aciertos (menos de {GAP_THRESHOLD} %).
                </li>
              ))}
              {gaps.weak.length === 0 && coverage.taskAnsweredCoverage === null && (
                <li>{NO_DATA}: responde preguntas para detectar tareas débiles.</li>
              )}
              {gaps.unexplored.length > 0 && <li>Tareas con preguntas que aún no has practicado: {gaps.unexplored.length}.</li>}
              {gaps.withoutQuestions.length > 0 && (
                <li>Tareas que el banco todavía no cubre: {gaps.withoutQuestions.length}.</li>
              )}
            </ul>
          )}

          <h3>Por tarea ECO</h3>
          <div className="table-wrap">
            <table>
              <caption className="visually-hidden">Cobertura y rendimiento por tarea ECO</caption>
              <thead>
                <tr>
                  <th scope="col">Tarea</th>
                  <th scope="col">Preguntas</th>
                  <th scope="col">Cobertura</th>
                  <th scope="col">Porcentaje de aciertos</th>
                </tr>
              </thead>
              <tbody>
                {taskMetrics.map((t) => (
                  <tr key={t.taskId}>
                    <th scope="row">{t.title}</th>
                    <td>{t.metrics.total}</td>
                    <td>{formatPercent(t.metrics.coverage)}</td>
                    <td>{formatPercent(t.metrics.performance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  )
}
