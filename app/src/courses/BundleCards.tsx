import { Link } from 'react-router-dom'
import { useAccess } from './access'
import { BUNDLES, bundlePath, discountFor, listText, minCourses, type BundleSale } from './bundles'
import styles from './Bundles.module.css'
import common from './courses.module.css'
import { formatClp } from './format'
import { outlineOf } from './outlines'
import type { BundlePackage } from './types'

const examOf = (courseId: string) => outlineOf(courseId)?.exam ?? courseId

/** Courses of a package that this person does not have. They are the only ones that are charged. */
function useMissing(courseIds: readonly string[]): string[] {
  const access = useAccess()
  const owned = access.status === 'ready' ? access.courses.map((c) => c.courseId) : []
  return courseIds.filter((id) => !owned.includes(id))
}

/** Named packages. With `onChoose` they fill the list of the same page; without it they lead to it. */
interface CardsProps {
  sale: BundleSale
  /** Courses ticked in the same page. */
  chosen?: readonly string[]
  onChoose?: (courseIds: string[]) => void
}

export function PackageCards({ sale, chosen, onChoose }: CardsProps) {
  return (
    <div className={styles.grid}>
      {sale.packages.map((p) => (
        <PackageCard key={p.packageId} pack={p} sale={sale} chosen={chosen} onChoose={onChoose} />
      ))}
    </div>
  )
}

function PackageCard({ pack, sale, chosen = [], onChoose }: CardsProps & { pack: BundlePackage }) {
  const missing = useMissing(pack.courseIds)
  const has = pack.courseIds.filter((id) => !missing.includes(id))
  const { offer } = pack
  const sold = missing.length >= minCourses(sale.tiers)
  const selected = sold && chosen.length === missing.length && missing.every((id) => chosen.includes(id))
  return (
    <article className={`card ${styles.card} ${selected ? styles.selected : ''}`}>
      <h3>{pack.name}</h3>
      <ul className={styles.names}>
        {pack.courseIds.map((id) => (
          <li key={id}>
            {examOf(id)}
            {has.includes(id) && <span className="muted"> (ya lo tienes)</span>}
          </li>
        ))}
      </ul>
      {sold && offer && (
        <>
          <p className={`${common.price} ${styles.total}`}>{formatClp(offer.totalClp)}</p>
          <p className={styles.saving}>
            Ahorras {formatClp(offer.listClp - offer.totalClp)}
          </p>
          <p className="muted">
            Por separado: <s>{formatClp(offer.listClp)}</s>
          </p>
        </>
      )}
      {sold && !offer && <p className={styles.saving}>{discountFor(sale.tiers, missing.length)} % de descuento</p>}
      {sold && has.length > 0 && <p>Pagas solo los {missing.length} cursos que te faltan.</p>}
      <div>
        {!sold ? (
          missing.length === 0 ? (
            <p>Ya tienes todos estos cursos.</p>
          ) : (
            <Link className="btn" to={`/cursos/${missing[0]}`}>
              Ver el curso que te falta: {examOf(missing[0])}
            </Link>
          )
        ) : onChoose ? (
          <button type="button" className="btn" aria-pressed={selected} onClick={() => onChoose(missing)}>
            {selected ? 'Elegido' : 'Elegir'}<span className="visually-hidden"> {pack.name}</span>
          </button>
        ) : (
          <Link className="btn btn-primary" to={bundlePath(missing)}>
            Ver paquete<span className="visually-hidden">: {pack.name}</span>
          </Link>
        )}
      </div>
    </article>
  )
}

/** Below the list of courses, only when the API sells bundles. */
export function PackageSection({ sale }: { sale: BundleSale | null | undefined }) {
  if (!sale || sale.tiers.length === 0) return null
  return (
    <section className={styles.packages} aria-labelledby="paquetes">
      <h2 id="paquetes">Lleva más de un curso y paga menos</h2>
      <p className="lead">
        Desde {minCourses(sale.tiers)} cursos tienes {discountFor(sale.tiers, minCourses(sale.tiers))} % de descuento. Mientras más cursos llevas, más ahorras.
      </p>
      <PackageCards sale={sale} />
      <p className={common.marks}>
        <Link to={BUNDLES}>Armar mi propio paquete</Link>
      </p>
    </section>
  )
}

/** In the purchase box of a course: the smallest package that has it, and the way to choose others. */
export function PackageHint({ sale, courseId }: { sale: BundleSale | null | undefined; courseId: string }) {
  const pack = [...(sale?.packages ?? [])].sort((a, b) => a.courseIds.length - b.courseIds.length).find((p) => p.courseIds.includes(courseId))
  const missing = useMissing(pack?.courseIds ?? [])
  if (!sale || sale.tiers.length === 0) return null
  const sold = pack && missing.length >= minCourses(sale.tiers)
  return (
    <section className="notice notice-info" aria-label="Paquetes con este curso">
      {sold ? (
        <>
          <p>
            <strong>Llévalo en la {pack.name}</strong> con {listText(missing.filter((id) => id !== courseId).map(examOf))}
            {pack.offer
              ? `: ${formatClp(pack.offer.totalClp)} en total, ${formatClp(pack.offer.listClp - pack.offer.totalClp)} menos que por separado.`
              : `, con ${discountFor(sale.tiers, missing.length)} % de descuento.`}
          </p>
          <p>
            <Link to={bundlePath(missing)}>Ver paquete</Link> o <Link to={bundlePath([courseId])}>combinarlo con otro curso</Link>
          </p>
        </>
      ) : (
        <p>
          Desde {minCourses(sale.tiers)} cursos tienes {discountFor(sale.tiers, minCourses(sale.tiers))} % de descuento.{' '}
          <Link to={bundlePath([courseId])}>Armar un paquete con este curso</Link>
        </p>
      )}
    </section>
  )
}
