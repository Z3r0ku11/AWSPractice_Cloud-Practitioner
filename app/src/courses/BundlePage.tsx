import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import PagePanel from '../components/PagePanel'
import { useAccess } from './access'
import brochure from './Brochures.module.css'
import { PackageCards } from './BundleCards'
import { bundlePath, discountFor, minCourses, nextTier, parseCourses, type BundleSale } from './bundles'
import styles from './Bundles.module.css'
import BuyButton from './BuyButton'
import { coursesConfig } from './config'
import common from './courses.module.css'
import { formatClp } from './format'
import { outlineOf, PRACTICE_DAYS } from './outlines'
import { useToken } from './session'
import type { BundleQuote, CatalogResponse } from './types'
import { ErrorNotice, SignInLink } from './ui'
import { useApi } from './useApi'

export function Paquetes() {
  const catalog = useApi<CatalogResponse>(coursesConfig.apiUrl ? '/api/catalog' : null)
  const sale = catalog.status === 'ready' ? catalog.data.bundles : undefined
  const closed = !coursesConfig.apiUrl || (catalog.status === 'ready' && !sale?.tiers.length)
  return (
    <div className="stack">
      <PagePanel title="Paquetes de cursos" back={{ to: '/cursos', label: 'Todos los cursos' }}>
        <p className="lead">Elige los cursos que quieres y págalos juntos, por menos. Cada curso queda contigo para siempre.</p>
      </PagePanel>
      {catalog.status === 'loading' && <p role="status">Cargando los paquetes…</p>}
      {catalog.status === 'error' && <ErrorNotice error={catalog.error} onRetry={catalog.retry} />}
      {closed && <p className="notice">Los paquetes aún no están disponibles.</p>}
      {catalog.status === 'ready' && sale && !closed && <Builder catalog={catalog.data} sale={sale} />}
    </div>
  )
}

const plural = (n: number) => `${n} ${n === 1 ? 'curso' : 'cursos'}`

function Builder({ catalog, sale }: { catalog: CatalogResponse; sale: BundleSale }) {
  const [params, setParams] = useSearchParams()
  const access = useAccess()
  const box = useRef<HTMLHeadingElement>(null)
  const owned = access.status === 'ready' ? access.courses.map((c) => c.courseId) : []
  const onSale = catalog.courses.filter((c) => c.product?.active && outlineOf(c.courseId))
  const free = onSale.map((c) => c.courseId).filter((id) => !owned.includes(id))
  // The choice also lives in the address, so it survives the sign-in and the way back from the payment.
  // The router updates the address a moment later: the boxes follow their own copy.
  const address = params.get('cursos') ?? ''
  const [seen, setSeen] = useState(address)
  const [picked, setPicked] = useState(address)
  if (seen !== address) {
    setSeen(address)
    setPicked(address)
  }
  const chosen = parseCourses(picked, free)
  const [arrivedReady] = useState(chosen.length >= minCourses(sale.tiers))

  const choose = (courseIds: readonly string[]) => {
    setPicked(courseIds.join(','))
    setParams(courseIds.length > 0 ? { cursos: courseIds.join(',') } : {}, { replace: true, preventScrollReset: true })
  }
  return (
    <div className={common.layout}>
      <div className={`stack ${brochure.body}`}>
        {sale.packages.length > 0 && (
          <section aria-labelledby="listos">
            <h2 id="listos">Paquetes listos</h2>
            <PackageCards
              sale={sale}
              chosen={chosen}
              onChoose={(courseIds) => {
                choose(courseIds)
                box.current?.focus()
              }}
            />
          </section>
        )}
        <section aria-labelledby="armar">
          <h2 id="armar">Arma tu paquete</h2>
          <p>{[...sale.tiers].sort((a, b) => a.minCourses - b.minCourses).map((t) => `Desde ${plural(t.minCourses)}: ${t.discountPercent}\u00a0%`).join(' · ')}</p>
          <fieldset className="field">
            <legend>Cursos</legend>
            {onSale.map(({ courseId, title, product }) => {
              const has = owned.includes(courseId)
              return (
                <label key={courseId} className={styles.label}>
                  <input
                    type="checkbox"
                    checked={chosen.includes(courseId)}
                    disabled={has}
                    onChange={(e) => choose(e.target.checked ? [...chosen, courseId] : chosen.filter((id) => id !== courseId))}
                  />
                  <span className={styles.option}>
                    {title}{' '}
                    <span className="muted">{has ? 'Ya lo tienes' : product?.priceClp !== undefined && formatClp(product.priceClp)}</span>
                  </span>
                </label>
              )
            })}
          </fieldset>
        </section>
        <section aria-labelledby="reglas">
          <h2 id="reglas">Qué incluye</h2>
          <ul>
            <li>Los cursos completos, para siempre, con un solo pago. Puedes empezar por el que quieras.</li>
            <li>El curso PMP trae sus pruebas de práctica por {PRACTICE_DAYS} días desde el pago. Las de AWS se compran aparte.</li>
            <li>El descuento depende de los cursos que compras juntos. Los que ya tienes no se cobran ni se cuentan.</li>
            <li>No se suma a otras ofertas ni rebaja compras anteriores.</li>
          </ul>
        </section>
      </div>
      <aside className={`card ${common.buy} ${styles.box} ${arrivedReady ? styles.first : ''}`} aria-label="Tu paquete">
        <h2 ref={box} tabIndex={-1} className={styles.title}>
          Tu paquete
        </h2>
        <Total key={chosen.join()} sale={sale} chosen={chosen} available={free.length} />
      </aside>
    </div>
  )
}

function Total({ sale, chosen, available }: { sale: BundleSale; chosen: readonly string[]; available: number }) {
  const token = useToken()
  const least = minCourses(sale.tiers)
  const enough = chosen.length >= least
  const quote = useApi<BundleQuote>(enough && token ? `/api/bundles/quote?courses=${chosen.map(encodeURIComponent).join(',')}` : null)
  const next = nextTier(sale.tiers, chosen.length, available)
  const [changed, setChanged] = useState<string | null>(null)

  if (available < least) return <p>Ya tienes casi todos los cursos. No quedan suficientes para un paquete.</p>
  if (!enough) {
    return (
      <>
        <p role="status">
          {chosen.length === 0 ? `Elige al menos ${plural(least)}.` : `Agrega ${plural(least - chosen.length)} más para tener ${discountFor(sale.tiers, least)} % de descuento.`}
        </p>
        {chosen.length === 1 && <Link to={`/cursos/${chosen[0]}`}>Comprar solo el curso {outlineOf(chosen[0])?.exam}</Link>}
      </>
    )
  }
  return (
    <>
      <ul>
        {chosen.map((id) => (
          <li key={id}>{outlineOf(id)?.exam}</li>
        ))}
      </ul>
      {!token && (
        <>
          <p>
            {plural(chosen.length)} con {discountFor(sale.tiers, chosen.length)} % de descuento. Ingresa con tu cuenta para ver el precio.
          </p>
          <SignInLink returnTo={bundlePath(chosen)}>Ver precio e inscribirme</SignInLink>
        </>
      )}
      {changed && (
        <p role="alert" className="notice notice-info">
          {changed}
        </p>
      )}
      {quote.status === 'loading' && <p role="status">Calculando el precio…</p>}
      {quote.status === 'error' && <ErrorNotice error={quote.error} onRetry={quote.retry} />}
      {quote.status === 'ready' && (
        <div role="status">
          <dl className={styles.sum}>
            <div>
              <dt>Por separado</dt>
              <dd>
                <s>{formatClp(quote.data.listClp)}</s>
              </dd>
            </div>
            <div>
              <dt>Ahorras</dt>
              <dd>{formatClp(quote.data.listClp - quote.data.totalClp)}</dd>
            </div>
          </dl>
          <p className={common.price}>{formatClp(quote.data.totalClp)}</p>
        </div>
      )}
      {quote.status === 'ready' && (
        <BuyButton
          purchase={{ courseIds: chosen, clientAmount: quote.data.totalClp }}
          home="/mi-espacio/cursos"
          label={`Comprar ${plural(chosen.length)}`}
          onPriceChanged={(message) => {
            setChanged(message)
            quote.retry()
          }}
        />
      )}
      {next && (
        <p>
          Con {plural(next.missing)} más, el descuento sube a {next.discountPercent} %.
        </p>
      )}
    </>
  )
}
