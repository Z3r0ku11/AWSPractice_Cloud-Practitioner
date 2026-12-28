import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAccess } from './access'
import { goToPayment } from './checkout'
import styles from './courses.module.css'
import { ApiError, request } from './http'
import type { CheckoutResponse } from './types'

interface Props {
  /** What is bought, and the price on screen: the API compares it with its own. */
  purchase: ({ productId: string } | { courseIds: readonly string[] }) & { clientAmount: number }
  /** Where the purchase opens. */
  home: string
  label: string
  /** The API has another price now and charged nothing. Whoever shows the price asks for it again, and says it. */
  onPriceChanged: (message: string) => void
}

export default function BuyButton({ purchase, home, label, onPriceChanged }: Props) {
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
      const result = await request<CheckoutResponse>('/api/checkout', { method: 'POST', body: purchase })
      if (result.kind === 'enrolled') enter()
      else goToPayment(result.url, result.token)
    } catch (e) {
      const code = e instanceof ApiError ? e.code : ''
      if (code === 'ALREADY_ENROLLED' && 'productId' in purchase) {
        enter()
        return
      }
      // One course of the bundle was bought meanwhile: the list is made again without it.
      if (code === 'ALREADY_ENROLLED' && access.status === 'ready') access.refresh()
      const message = e instanceof Error ? e.message : 'Ocurrió un error inesperado.'
      if (code === 'PRICE_CHANGED') onPriceChanged(message)
      else setError(message)
      setBusy(false)
    }
  }
  return (
    <>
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
