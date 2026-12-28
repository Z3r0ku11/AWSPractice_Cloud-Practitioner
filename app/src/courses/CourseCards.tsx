import { Link, useSearchParams } from 'react-router-dom'
import Emblem from '../components/Emblem'
import { useBankTotal } from '../hooks/useData'
import { bankPhrase, capitalize } from '../lib/format'
import { PackageSection } from './BundleCards'
import { coursesConfig } from './config'
import styles from './CourseCards.module.css'
import CourseCover from './CourseCover'
import CourseIcon from './CourseIcon'
import common from './courses.module.css'
import { formatClp } from './format'
import {
  AREAS,
  areaOf,
  AWS_MARKS,
  finalName,
  IA_MARKS,
  IA_OWN,
  INDEPENDENCE,
  lessonCount,
  outlines,
  paceText,
  PMI_MARKS,
  rhythmText,
  studyText,
  type CourseOutline,
} from './outlines'
import { PriceTerm, PromoStrip } from './PromoCards'
import { useToken } from './session'
import type { CatalogResponse, Product, Promo } from './types'
import { useApi } from './useApi'
import { useAvailable } from './useAvailable'

function BankLine({ certId }: { certId: string }) {
  const bank = useBankTotal(certId)
  return (
    bank !== null && (
      <li>
        <CourseIcon name="practice" />
        {capitalize(bankPhrase(bank))}
      </li>
    )
  )
}

function CourseCard({ outline: o, product, promo }: { outline: CourseOutline; product?: Product | null; promo?: Promo | null }) {
  return (
    <article className={`card ${styles.card}`}>
      <div className={styles.cover}>
        <CourseCover courseId={o.courseId} />
        <span className={`badge ${styles.level}`}>{o.level}</span>
        <Emblem id={o.courseId} />
      </div>
      <div className={styles.body}>
        <p className={styles.exam}>{o.exam}</p>
        <h3>{o.title}</h3>
        <p>{o.summary}</p>
        <ul className={styles.facts}>
          <li>
            <CourseIcon name="calendar" />
            {rhythmText(o)}
          </li>
          <li>
            <CourseIcon name="time" />
            {studyText(o)}
          </li>
          <li>
            <CourseIcon name="classes" />
            {lessonCount(o)} {paceText(o).toLowerCase()}
          </li>
          <li>
            <CourseIcon name="mockExam" />
            {finalName(o)} de {o.mockExam.questions} preguntas
          </li>
          {o.certificationId && <BankLine certId={o.certificationId} />}
        </ul>
        <div className={styles.end}>
          {product?.active && product.priceClp !== undefined && (
            <div>
              <p className={common.price}>{formatClp(product.priceClp)}</p>
              <PriceTerm promo={promo} product={product} />
            </div>
          )}
          <Link className="btn btn-primary" to={`/cursos/${o.courseId}`}>
            Ver curso<span className="visually-hidden">: {o.title}</span>
          </Link>
        </div>
      </div>
    </article>
  )
}

function Strip({ catalog, promo }: { catalog: CatalogResponse; promo: Promo }) {
  return <PromoStrip promo={promo} available={useAvailable(catalog).length} />
}

/** The catalog, by area. The area is in the address, so that a link can open it. The price is shown only with a session. */
export default function CourseCards() {
  const token = useToken()
  const catalog = useApi<CatalogResponse>(coursesConfig.apiUrl ? '/api/catalog' : null)
  const promo = catalog.status === 'ready' ? catalog.data.promo : null
  const [params, setParams] = useSearchParams()
  const area = AREAS.find((a) => a.id === params.get('area'))?.id
  const shown = outlines.filter((o) => !area || areaOf(o) === area)
  const filters = [{ id: undefined, name: 'Todos', count: outlines.length }, ...AREAS.map((a) => ({ ...a, count: outlines.filter((o) => areaOf(o) === a.id).length }))]
  return (
    <>
      {promo && catalog.status === 'ready' && <Strip catalog={catalog.data} promo={promo} />}
      <div className={styles.filters} role="group" aria-label="Filtrar cursos por área">
        {filters.map((f) => (
          <button key={f.name} type="button" aria-pressed={f.id === area} onClick={() => setParams(f.id ? { area: f.id } : {}, { replace: true })}>
            {f.name} <span>{f.count}</span>
          </button>
        ))}
      </div>
      <p role="status" className="visually-hidden">
        {shown.length} cursos a la vista
      </p>
      <div className={styles.grid}>
        {shown.map((o) => (
          <CourseCard
            key={o.courseId}
            outline={o}
            promo={promo}
            product={token && catalog.status === 'ready' ? catalog.data.courses.find((c) => c.courseId === o.courseId)?.product : null}
          />
        ))}
      </div>
      {!promo && <PackageSection sale={catalog.status === 'ready' ? catalog.data.bundles : null} />}
      <p className={`muted ${common.small} ${common.marks}`}>
        {INDEPENDENCE} {PMI_MARKS} {AWS_MARKS} {IA_OWN} {IA_MARKS}
      </p>
    </>
  )
}
