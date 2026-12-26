import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAccess } from './access'
import { goToPayment } from './checkout'
import { coursesConfig } from './config'
import styles from './courses.module.css'
import { formatClp } from './format'
import { ApiError, request } from './http'
import { useToken } from './session'
import type { CheckoutResponse, Product } from './types'
import { ErrorNotice, SignInLink } from './ui'
import type { ApiState } from './useApi'

interface Props {
  /** The catalog request the product comes from. */
  catalog: ApiState<unknown> & { retry: () => void }
  product: Product | null | undefined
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
export default function EnrolBox({ catalog, product, page, home, owned, buyLabel, ownedText, term }: Props) {
  const token = useToken()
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
  return <Buy productId={product.productId} price={product.priceClp} home={home} label={buyLabel} term={term} />
}

function Buy({ productId, price, home, label, term }: { productId: string; price: number; home: string; label: string; term: string }) {
  const access = useAccess()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const enter = () => {
    if (access.status === 'ready') access.refresh()
    navigate(home)
  }
  const buy = async () => {
    setBusy(true)
    setError(null)
    try {
      const result = await request<CheckoutResponse>('/api/checkout', {
        method: 'POST',
        body: { productId, clientAmount: price },
      })
      if (result.kind === 'enrolled') enter()
      else goToPayment(result.url, result.token)
    } catch (e) {
      if (e instanceof ApiError && e.code === 'ALREADY_ENROLLED') {
        enter()
        return
      }
      setError(e instanceof Error ? e.message : 'Ocurrió un error inesperado.')
      setBusy(false)
    }
  }
  return (
    <>
      <p className={styles.price}>{formatClp(price)}</p>
      <p>{term}</p>
      <button type="button" className="btn btn-primary" onClick={buy} disabled={busy}>
        {busy ? 'Abriendo el pago…' : label}
      </button>
      <p className={`muted ${styles.small}`}>Pagas en Webpay. El acceso se abre cuando el pago queda aprobado.</p>
      {error && (
        <p role="alert" className="notice notice-bad">
          {error}
        </p>
      )}
    </>
  )
}
