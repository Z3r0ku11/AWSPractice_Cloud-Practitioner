import { Link } from 'react-router-dom'
import type { CertificationConfig } from '../certifications'
import { availabilityClass, availabilityLabel } from '../lib/catalog'
import { outlines } from '../courses/outlines'
import { NO_DATA } from '../lib/format'
import styles from './CertCard.module.css'

interface Props {
  cert: CertificationConfig
  /** Total ACTIVE questions from catalog-counts (inactive banks are never added); null while unknown. */
  total: number | null
  /** Questions with at least one recorded attempt. */
  answered: number
  showDomains?: boolean
  /** Message when the counts failed to load; shows an error state instead of data. */
  error?: string | null
  onRetry?: () => void
}

export default function CertCard({ cert, total, answered, showDomains = false, error = null, onRetry }: Props) {
  const hasBank = total !== null && total > 0
  // A: active bank with questions, B: no active questions (Banco en preparación), C: unknown count, D: load error.
  const emptyBank = total === 0 && !error
  const answeredShown = total === null ? 0 : Math.min(answered, total)
  const course = outlines.find((o) => o.certificationId === cert.id)
  return (
    <article className={`card ${styles.card} ${cert.accent === 'pmp' ? styles.pmp : styles.aws}`}>
      <p className={styles.code}>{cert.code}</p>
      <h3>{cert.name}</h3>
      <p className="muted">
        {cert.vendor} · {cert.level}
      </p>
      <p>
        {hasBank ? (
          <span className={availabilityClass(cert)}>{availabilityLabel(cert, total)}</span>
        ) : (
          emptyBank && <span className="badge badge-warn">Banco en preparación</span>
        )}
      </p>
      {error && (
        <p className="notice notice-bad">
          No se pudo cargar el conteo de {cert.code}.
          {onRetry && (
            <>
              {' '}
              <button type="button" className="btn" onClick={onRetry}>
                Reintentar
              </button>
            </>
          )}
        </p>
      )}
      <dl className={styles.facts}>
        <div>
          <dt>Preguntas</dt>
          <dd>{error ? NO_DATA : emptyBank ? '0 preguntas activas' : total === null ? NO_DATA : total}</dd>
        </div>
        <div>
          <dt>Progreso</dt>
          <dd>
            {hasBank && answeredShown > 0 ? `${answeredShown} de ${total} respondidas` : NO_DATA}
          </dd>
        </div>
      </dl>
      {showDomains && (
        <>
          <h4 className={styles.sub}>Dominios y pesos</h4>
          <ul className={styles.domains}>
            {cert.domains.map((d) => (
              <li key={d.id}>
                {d.name} ({d.weightPercent} %)
              </li>
            ))}
          </ul>
          <p className="muted">
            {`Examen: ${cert.exam?.questionCount ?? 'Sin datos'} preguntas, ${
              cert.exam?.durationMinutes != null ? `${cert.exam.durationMinutes} min` : 'duración sin datos'
            } (fuente: docs/exam-parameters.md).`}
          </p>
        </>
      )}
      <div className="row">
        <Link className="btn" to={`/certificaciones/${cert.id}`}>
          Ver panel
          <span className="visually-hidden"> de {cert.code}</span>
        </Link>
        {hasBank ? (
          <Link className="btn btn-primary" to={`/practica?cert=${cert.id}`}>
            Practicar
            <span className="visually-hidden"> {cert.code}</span>
          </Link>
        ) : (
          <button type="button" className="btn btn-primary" disabled aria-describedby={`sin-contenido-${cert.id}`}>
            Practicar
            <span className="visually-hidden"> {cert.code}</span>
          </button>
        )}
        {course && (
          <Link className="btn" to={`/cursos/${course.courseId}`}>
            Curso de preparación
            <span className="visually-hidden"> para {cert.code}</span>
          </Link>
        )}
      </div>
      {!hasBank && (
        <p id={`sin-contenido-${cert.id}`} className="muted">
          Sin preguntas activas: no se puede iniciar la práctica.
        </p>
      )}
    </article>
  )
}


