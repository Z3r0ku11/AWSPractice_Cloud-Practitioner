import { Link } from 'react-router-dom'
import { coursesConfig } from './config'
import { formatClp, formatDate } from './format'
import space from './MySpace.module.css'
import { hasReceipt, ORDER_STATUS, ORDERS } from './spaceData'
import type { Order, ReceiptResponse } from './types'
import { ErrorNotice } from './ui'
import { useApi } from './useApi'
import { useDownload } from './useDownload'

const receiptPath = (orderId: string) => `/api/me/orders/${encodeURIComponent(orderId)}/receipt`

function DownloadButton({ orderId, buyOrder }: Pick<Order, 'orderId' | 'buyOrder'>) {
  const { error, download } = useDownload()
  return (
    <>
      <button type="button" className="btn" onClick={() => download(`${receiptPath(orderId)}?formato=html`, `comprobante-${buyOrder}.html`)}>
        Descargar<span className="visually-hidden"> comprobante de la orden {buyOrder}</span>
      </button>
      {error && (
        <p role="alert" className="notice notice-bad">
          {error}
        </p>
      )}
    </>
  )
}

export function ReceiptActions({ order }: { order: Order }) {
  if (!hasReceipt(order)) return null
  return (
    <div className={space.actions}>
      <Link className="btn" to={`${ORDERS}?comprobante=${encodeURIComponent(order.orderId)}`}>
        Ver comprobante<span className="visually-hidden"> de la orden {order.buyOrder}</span>
      </Link>
      <DownloadButton {...order} />
    </div>
  )
}

export function Receipt({ orderId }: { orderId: string }) {
  const state = useApi<ReceiptResponse>(receiptPath(orderId))
  return (
    <>
      <p>
        <Link to={ORDERS}>Volver a mis inscripciones</Link>
      </p>
      {state.status === 'loading' && <p role="status">Cargando el comprobante…</p>}
      {state.status === 'error' &&
        (state.error.code === 'RECEIPT_NOT_FOUND' ? (
          <p className="notice notice-info">
            No encontramos ese comprobante en tu cuenta. Solo las inscripciones pagadas tienen uno. Si pagaste y no aparece, <Link to="/contacto">escríbenos</Link>.
          </p>
        ) : (
          <ErrorNotice error={state.error} onRetry={state.retry} />
        ))}
      {state.status === 'ready' && <Details receipt={state.data} />}
    </>
  )
}

function Details({ receipt }: { receipt: ReceiptResponse }) {
  const { orderId, buyOrder, status, paidAt, buyer, items, listClp, totalClp, payment, noWithdrawal } = receipt
  const card = [
    payment.cardLast4 && `Tarjeta terminada en ${payment.cardLast4}`,
    payment.installments !== undefined && (payment.installments > 1 ? `${payment.installments} cuotas` : 'Sin cuotas'),
  ].filter(Boolean)
  const facts: [string, string | undefined][] = [
    ['Orden', buyOrder],
    ['Fecha de pago', formatDate(paidAt)],
    ['Titular', buyer.name],
    ['Correo', buyer.email],
    ['Medio de pago', card.join(' · ')],
    ['Código de autorización', payment.authorizationCode],
  ]
  return (
    <section className="card" aria-labelledby="comprobante">
      <div className={space.receiptHead}>
        <h2 id="comprobante">Comprobante de inscripción</h2>
        <span className={ORDER_STATUS[status].badge}>{ORDER_STATUS[status].label}</span>
      </div>
      {(payment.simulated || coursesConfig.simulatedLogin) && <p className="notice notice-info">Pago simulado: no se cobró dinero.</p>}
      <dl className={space.facts}>
        {facts.map(
          ([name, value]) =>
            value && (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ),
        )}
      </dl>
      <h3>Lo que incluye</h3>
      <ul className={space.lines}>
        {items.map((item) => (
          <li key={item.name}>
            <div>
              <p className={space.name}>{item.name}</p>
              <p className="muted">{item.access}</p>
            </div>
            <span className={space.figure}>{formatClp(item.paidClp)}</span>
          </li>
        ))}
        <li className={space.total}>
          <strong>Total pagado</strong>
          <strong className={space.figure}>{formatClp(totalClp)}</strong>
        </li>
      </ul>
      {listClp > totalClp && (
        <p className="muted">
          Por separado {formatClp(listClp)}: ahorraste {formatClp(listClp - totalClp)}
        </p>
      )}
      {noWithdrawal && (
        <p>
          {noWithdrawal.text} Lo aceptaste el {formatDate(noWithdrawal.acceptedAt)}. <Link to="/condiciones">Condiciones de inscripción</Link>
        </p>
      )}
      <p>
        <strong>Este comprobante no es una boleta ni una factura.</strong>
      </p>
      <DownloadButton orderId={orderId} buyOrder={buyOrder} />
    </section>
  )
}
