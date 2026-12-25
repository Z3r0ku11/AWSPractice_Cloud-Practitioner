import { Link } from 'react-router-dom'
import Emblem from '../components/Emblem'
import SegmentBand from '../components/SegmentBand'
import { useBankTotal } from '../hooks/useData'
import { bankPhrase, capitalize } from '../lib/format'
import { coursesConfig } from './config'
import styles from './courses.module.css'
import { formatClp } from './format'
import { durationText, INDEPENDENCE, lessonCount, lessonSegments, outlines, paceText, PMI_MARKS, rhythmText } from './outlines'
import { useToken } from './session'
import type { CatalogResponse } from './types'
import { useApi } from './useApi'

function BankLine({ certId }: { certId: string }) {
  const bank = useBankTotal(certId)
  return (
    bank !== null && (
      <p>
        <strong>{capitalize(bankPhrase(bank))}</strong>
      </p>
    )
  )
}

/** The three certification courses. Titles are public; the price is asked for, and shown, only with a session. */
export default function CourseCards() {
  const token = useToken()
  const catalog = useApi<CatalogResponse>(coursesConfig.apiUrl && token ? '/api/catalog' : null)
  return (
    <>
      <div className="grid grid-fit">
        {outlines.map((o) => {
          const product =
            catalog.status === 'ready' ? catalog.data.courses.find((c) => c.courseId === o.courseId)?.product : null
          return (
            <article key={o.courseId} className={`card ${styles.cardTop}`}>
              <p className={styles.identity}>
                <Emblem id={o.courseId} />
                {o.exam}
              </p>
              <h3>{o.title}</h3>
              <p>{o.summary}</p>
              <SegmentBand label="Clases por módulo" unit="clases" accent={o.accent} segments={lessonSegments(o)} />
              {rhythmText(o) && <p className={styles.rhythm}>{rhythmText(o)}</p>}
              <p className="muted">
                {o.modules.length} módulos y {lessonCount(o)} clases.
              </p>
              {o.studyTime && (
                <p>
                  <strong>{o.studyTime}</strong>
                </p>
              )}
              {o.hours !== undefined && (
                <p>
                  <strong>Duración estimada: {durationText(o)}</strong>
                </p>
              )}
              <p>{paceText(o)}, a tu ritmo.</p>
              <p>
                <strong>Simulador de {o.mockExam.questions} preguntas</strong>
              </p>
              {o.certificationId && <BankLine certId={o.certificationId} />}
              <div className={styles.cardEnd}>
                {product?.active && product.priceClp !== undefined && (
                  <p className={styles.price}>{formatClp(product.priceClp)}</p>
                )}
                <Link className="btn btn-primary" to={`/cursos/${o.courseId}`}>
                  Ver curso<span className="visually-hidden">: {o.title}</span>
                </Link>
              </div>
            </article>
          )
        })}
      </div>
      <p className={`muted ${styles.small} ${styles.marks}`}>
        {INDEPENDENCE} {PMI_MARKS}
      </p>
    </>
  )
}
