import { useId, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAccess } from './access'
import { goToPayment } from './checkout'
import styles from './courses.module.css'
import { ApiError, request } from './http'
import type { CheckoutResponse } from './types'
import { ACCEPT, NO_REFUND, NO_WITHDRAWAL, OTHER_RIGHTS, WITHDRAWAL_VERSION } from './withdrawal'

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
  const [accepted, setAccepted] = useState(false)
  const [missing, setMissing] = useState(false)
  const box = useRef<HTMLInputElement>(null)
  const id = useId()

  const enter = () => {
    if (access.status === 'ready') access.refresh()
    navigate(home)
  }
  const buy = async () => {
    if (!accepted) {
      setMissing(true)
      box.current?.focus()
      return
    }
    setBusy(true)
    setError(null)
    try {
      const result = await request<CheckoutResponse>('/api/checkout', { method: 'POST', body: { ...purchase, noWithdrawal: { accepted, version: WITHDRAWAL_VERSION } } })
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
      <p className={styles.warning}>{NO_WITHDRAWAL}</p>
      <p className={styles.small}>
        {NO_REFUND} {OTHER_RIGHTS} <Link to="/condiciones">Condiciones de inscripción</Link>
      </p>
      <label className={styles.accept}>
        <input
          ref={box}
          type="checkbox"
          checked={accepted}
          aria-required="true"
          aria-invalid={missing}
          aria-describedby={missing ? id : undefined}
          onChange={(e) => {
            setAccepted(e.target.checked)
            setMissing(false)
          }}
        />
        <span>{ACCEPT}</span>
      </label>
      {missing && (
        <p id={id} role="alert" className="notice notice-bad">
          Marca la casilla para continuar.
        </p>
      )}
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
