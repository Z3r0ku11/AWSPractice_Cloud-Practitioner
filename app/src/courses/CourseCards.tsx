import { Link } from 'react-router-dom'
import SegmentBand from '../components/SegmentBand'
import { coursesConfig } from './config'
import CourseEmblem from './CourseEmblem'
import styles from './courses.module.css'
import { formatClp } from './format'
import { INDEPENDENCE, lessonCount, lessonSegments, outlines, PMI_MARKS } from './outlines'
import type { CatalogResponse } from './types'
import { ErrorNotice } from './ui'
import { useApi } from './useApi'

/** The three certification courses. Titles are public; prices come from the API. */
export default function CourseCards() {
  const catalog = useApi<CatalogResponse>(coursesConfig.apiUrl ? '/api/catalog' : null)
  return (
    <>
      {catalog.status === 'error' && <ErrorNotice error={catalog.error} onRetry={catalog.retry} />}
      <div className="grid grid-fit">
        {outlines.map((o) => {
          const product =
            catalog.status === 'ready' ? catalog.data.courses.find((c) => c.courseId === o.courseId)?.product : null
          return (
            <article key={o.courseId} className={`card ${styles.cardTop}`}>
              <p className={styles.identity}>
                <CourseEmblem courseId={o.courseId} />
                {o.exam}
              </p>
              <h3>{o.title}</h3>
              <p>{o.summary}</p>
              <SegmentBand label="Lecciones por módulo" unit="lecciones" accent={o.accent} segments={lessonSegments(o)} />
              <p className="muted">
                {o.modules.length} módulos, {lessonCount(o)} lecciones y un simulacro de {o.mockExam.questions} preguntas.
              </p>
              <div className={styles.cardEnd}>
                {catalog.status !== 'error' && (
                  <p className={product?.active ? styles.price : 'muted'}>
                    {catalog.status === 'loading'
                      ? 'Cargando precio…'
                      : product?.active
                        ? formatClp(product.priceClp)
                        : 'Inscripciones aún no abiertas'}
                  </p>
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
