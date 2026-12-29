import { Link } from 'react-router-dom'
import { bundlePath, BUNDLES } from './bundles'
import styles from './Bundles.module.css'
import common from './courses.module.css'
import { formatClp } from './format'
import { lastDay, nextDay } from './promo'
import type { Product, Promo } from './types'

const paid = ({ buy, pay }: Promo) => `Lleva ${buy} cursos y paga ${pay}`

/** Above the list of courses, while the promotion lasts. */
export function PromoStrip({ promo, available }: { promo: Promo; available: number }) {
  const reachable = available >= promo.buy
  return (
    <aside className={`card ${styles.strip}`} aria-label={promo.name}>
      <div>
        <p className={styles.stripTitle}>{reachable ? paid(promo) : 'Valor de lanzamiento'}</p>
        <p>
          {promo.name} hasta el {lastDay(promo)}.{reachable && ' Eliges los que quieras en una sola inscripción.'}
        </p>
      </div>
      {reachable && (
        <Link className="btn btn-primary" to={BUNDLES}>
          Elegir mis cursos
        </Link>
      )}
    </aside>
  )
}

/** Under a price: until when it lasts, and the one that follows. Nothing has been sold at that one, so it is not a "before". */
export function PriceTerm({ promo, product }: { promo: Promo | null | undefined; product: Product }) {
  if (!promo) return null
  return (
    <p className={`muted ${common.small} ${styles.after}`}>
      Valor de lanzamiento hasta el {lastDay(promo)}.
      {product.afterPromoClp !== undefined && ` Desde el ${nextDay(promo)}: ${formatClp(product.afterPromoClp)}.`}
    </p>
  )
}

/** In the purchase box of a course. */
export function PromoHint({ promo, courseId, available }: { promo: Promo; courseId: string; available: number }) {
  if (available < promo.buy) return null
  return (
    <section className="notice notice-info" aria-label={paid(promo)}>
      <p>
        <strong>{paid(promo)}.</strong> Suma otros {promo.buy - 1} a este y uno va sin costo.
      </p>
      <p>
        <Link to={bundlePath([courseId])}>Elegir los otros {promo.buy - 1}</Link>
      </p>
    </section>
  )
}
