import { Link } from 'react-router-dom'
import type { CertificationConfig } from '../certifications'
import { bankFigure, NO_DATA } from '../lib/format'
import styles from './CertCard.module.css'
import Emblem from './Emblem'
import SegmentBand from './SegmentBand'

interface Props {
  cert: CertificationConfig
  /** Total ACTIVE questions from catalog-counts (inactive banks are never added); null while unknown. */
  total: number | null
  /** Message when the counts failed to load; shows an error state instead of data. */
  error?: string | null
  onRetry?: () => void
}

/** Public card of the practice tests of a certification. */
export default function CertCard({ cert, total, error = null, onRetry }: Props) {
  const emptyBank = total === 0 && !error
  const questions = cert.exam?.questionCount
  return (
    <article className={`card ${styles.card}`}>
      <p className={styles.top}>
        <span className={styles.code}>
          <Emblem id={cert.id} />
          {cert.code}
        </span>
        {emptyBank && <span className="badge badge-warn">Banco en preparación</span>}
      </p>
      <h3>{cert.name}</h3>
      <p className="muted">
        {cert.vendor} · {cert.level}
      </p>
      <SegmentBand
        label="Peso de cada dominio en el examen"
        unit="%"
        accent={cert.accent}
        segments={cert.domains.map((d) => ({ name: d.name, value: d.weightPercent }))}
      />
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
          <dt>Banco</dt>
          <dd>{error || total === null ? NO_DATA : `${bankFigure(total)} preguntas`}</dd>
        </div>
        <div>
          <dt>Simulador</dt>
          <dd>{questions == null ? NO_DATA : `${questions} preguntas`}</dd>
        </div>
      </dl>
      <div className={`row ${styles.actions}`}>
        <Link className="btn" to={`/certificaciones/${cert.id}`}>
          Ver pruebas
          <span className="visually-hidden"> de {cert.code}</span>
        </Link>
      </div>
    </article>
  )
}
