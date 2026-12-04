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
}

export default function CertCard({ cert, total, answered, showDomains = false }: Props) {
  const hasBank = cert.bankId !== null && total !== null && total > 0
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
      <dl className={styles.facts}>
        <div>
          <dt>Preguntas</dt>
          <dd>{total === null ? NO_DATA : total}</dd>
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
            {cert.exam
              ? `Examen: ${cert.exam.questionCount} preguntas, ${cert.exam.durationMinutes} min (valores de la guía oficial, verificar antes de publicar).`
              : 'Formato del examen: sin verificar.'}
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
