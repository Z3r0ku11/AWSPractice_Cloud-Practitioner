import { useState } from 'react'
import { Link } from 'react-router-dom'
import BuyButton from './BuyButton'
import { coursesConfig } from './config'
import styles from './courses.module.css'
import { formatClp } from './format'
import { PriceTerm } from './PromoCards'
import { useToken } from './session'
import type { Product, Promo } from './types'
import { ErrorNotice, SignInLink } from './ui'
import type { ApiState } from './useApi'

interface Props {
  /** The catalog request the product comes from. */
  catalog: ApiState<unknown> & { retry: () => void }
  product: Product | null | undefined
  promo: Promo | null | undefined
  /** Address of this page, to come back to it after signing in. */
  page: string
  /** Where the purchase opens. */
  home: string
  owned: boolean
  buyLabel: string
  ownedText: string
  /** How long the purchase lasts. */
  term: string
}

/** Price and purchase. The price needs a session: without one the API does not send it, and if it did it is not shown. */
export default function EnrolBox({ catalog, product, promo, page, home, owned, buyLabel, ownedText, term }: Props) {
  const token = useToken()
  const [changed, setChanged] = useState<string | null>(null)
  if (owned) {
    return (
      <>
        <p>{ownedText}</p>
        <Link className="btn btn-primary" to={home}>
          Entrar
        </Link>
      </>
    )
  }
  if (!coursesConfig.apiUrl) return <p>Inscripciones aún no abiertas.</p>
  if (catalog.status === 'loading') return <p role="status">Consultando la inscripción…</p>
  if (catalog.status === 'error') return <ErrorNotice error={catalog.error} onRetry={catalog.retry} />
  if (!product?.active) return <p>Inscripciones aún no abiertas.</p>
  if (!token) {
    return (
      <>
        <p>Ingresa con tu cuenta de Google o Microsoft para continuar.</p>
        <SignInLink returnTo={page}>Inscribirme</SignInLink>
      </>
    )
  }
  if (product.priceClp === undefined) {
    return <p className="notice">No pudimos obtener el valor. Vuelve a cargar la página en unos minutos.</p>
  }
  return (
    <>
      {changed && (
        <p role="alert" className="notice notice-info">
          {changed}
        </p>
      )}
      <p className={styles.price}>{formatClp(product.priceClp)}</p>
      <PriceTerm promo={promo} product={product} />
      <p>{term}</p>
      <BuyButton
        purchase={{ productId: product.productId, clientAmount: product.priceClp }}
        home={home}
        label={buyLabel}
        onPriceChanged={(message) => {
          setChanged(message)
          catalog.retry()
        }}
      />
    </>
  )
}
