import { Link } from 'react-router-dom'
import Emblem from '../components/Emblem'
import SegmentBand from '../components/SegmentBand'
import { useBankTotal } from '../hooks/useData'
import { bankPhrase, capitalize } from '../lib/format'
import { PackageSection } from './BundleCards'
import { coursesConfig } from './config'
import styles from './courses.module.css'
import { formatClp } from './format'
import {
  AWS_MARKS,
  finalName,
  IA_MARKS,
  IA_OWN,
  INDEPENDENCE,
  lessonCount,
  lessonSegments,
  outlines,
  paceText,
  PMI_MARKS,
  rhythmText,
  sessionsText,
  studyText,
} from './outlines'
import { PriceTerm, PromoStrip } from './PromoCards'
import { useToken } from './session'
import type { CatalogResponse, Promo } from './types'
import { useApi } from './useApi'
import { useAvailable } from './useAvailable'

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

function Strip({ catalog, promo }: { catalog: CatalogResponse; promo: Promo }) {
  return <PromoStrip promo={promo} available={useAvailable(catalog).length} />
}

/** Every course. Titles are public; the price is shown only with a session. */
export default function CourseCards() {
  const token = useToken()
  const catalog = useApi<CatalogResponse>(coursesConfig.apiUrl ? '/api/catalog' : null)
  const promo = catalog.status === 'ready' ? catalog.data.promo : null
  return (
    <>
      {promo && catalog.status === 'ready' && <Strip catalog={catalog.data} promo={promo} />}
      <div className="grid grid-fit">
        {outlines.map((o) => {
          const product =
            token && catalog.status === 'ready' ? catalog.data.courses.find((c) => c.courseId === o.courseId)?.product : null
          return (
            <article key={o.courseId} className={`card ${styles.cardTop}`}>
              <p className={styles.identity}>
                <Emblem id={o.courseId} />
                {o.exam}
              </p>
              <h3>{o.title}</h3>
              <p>{o.summary}</p>
              <SegmentBand label="Clases por módulo" unit="clases" accent={o.accent} segments={lessonSegments(o)} />
              <p className={styles.rhythm}>{rhythmText(o)}</p>
              <p>{sessionsText(o)}.</p>
              <p className="muted">
                {o.modules.length} módulos y {lessonCount(o)} clases.
              </p>
              <p>
                <strong>{studyText(o)}</strong>
              </p>
              <p>{paceText(o)}, a tu ritmo.</p>
              <p>
                <strong>{finalName(o)} de {o.mockExam.questions} preguntas</strong>
              </p>
              {o.certificationId && <BankLine certId={o.certificationId} />}
              <div className={styles.cardEnd}>
                {product?.active && product.priceClp !== undefined && (
                  <>
                    <p className={styles.price}>{formatClp(product.priceClp)}</p>
                    <PriceTerm promo={promo} product={product} />
                  </>
                )}
                <Link className="btn btn-primary" to={`/cursos/${o.courseId}`}>
                  Ver curso<span className="visually-hidden">: {o.title}</span>
                </Link>
              </div>
            </article>
          )
        })}
      </div>
      {!promo && <PackageSection sale={catalog.status === 'ready' ? catalog.data.bundles : null} />}
      <p className={`muted ${styles.small} ${styles.marks}`}>
        {INDEPENDENCE} {PMI_MARKS} {AWS_MARKS} {IA_OWN} {IA_MARKS}
      </p>
    </>
  )
}
