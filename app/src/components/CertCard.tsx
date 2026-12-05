import { Link } from 'react-router-dom'
import type { CertificationConfig } from '../certifications'
import { availabilityClass, availabilityLabel } from '../lib/catalog'
import { NO_DATA } from '../lib/format'
import styles from './CertCard.module.css'

interface Props {
  cert: CertificationConfig
  /** Total authorized questions from catalog-counts; null while unknown. */
  total: number | null
  /** Questions with at least one recorded attempt. */
  answered: number
  showDomains?: boolean
  /** Message when the counts failed to load; shows an error state instead of data. */
  error?: string | null
  onRetry?: () => void
}

export default function CertCard({ cert, total, answered, showDomains = false, error = null, onRetry }: Props) {
  const hasBank = cert.bankId !== null && total !== null && total > 0
  // A: bank with questions, B: authorized but empty bank, C: unknown count, D: load error.
  const emptyBank = cert.bankId !== null && total === 0 && !error
  const answeredShown = total === null ? 0 : Math.min(answered, total)
  return (
    <article className={`card ${styles.card} ${cert.accent === 'pmp' ? styles.pmp : styles.aws}`}>
      <p className={styles.code}>{cert.code}</p>
      <h3>{cert.name}</h3>
      <p className="muted">
        {cert.vendor} · {cert.level}
      </p>
      <p>
        <span className={availabilityClass(cert)}>{availabilityLabel(cert, total)}</span>
      </p>
      {emptyBank && <p className="notice">Banco en preparación</p>}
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
          <dd>{error ? NO_DATA : emptyBank ? '0 preguntas' : total === null || total === 0 ? NO_DATA : total}</dd>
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
        {hasBank && (
          <Link className="btn btn-primary" to={`/practica?cert=${cert.id}`}>
            Practicar
            <span className="visually-hidden"> {cert.code}</span>
          </Link>
        )}
      </div>
    </article>
  )
}


