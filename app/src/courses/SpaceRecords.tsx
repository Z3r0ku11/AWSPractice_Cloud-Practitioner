import { Link, useSearchParams } from 'react-router-dom'
import ThemeField from '../components/ThemeField'
import { coursesConfig } from './config'
import { formatClp, formatDate } from './format'
import space from './MySpace.module.css'
import { Receipt, ReceiptActions } from './Receipt'
import { newestFirst, ORDER_STATUS, orderName, type SpaceData } from './spaceData'
import { ErrorNotice } from './ui'

export function Certificates({ me }: Pick<SpaceData, 'me'>) {
  if (me.status === 'error') return <ErrorNotice error={me.error} onRetry={me.retry} />
  if (me.status !== 'ready') return <p role="status">Cargando tus certificados…</p>
  const valid = me.data.certificates.filter((c) => c.status === 'VALID')
  if (valid.length === 0) return <p>Aquí quedará el certificado de cada curso cuando apruebes su evaluación final.</p>
  return (
    <ul className={space.records}>
      {valid.map((c) => (
        <li key={c.certificateId}>
          <div>
            <p className={space.name}>{c.courseTitle}</p>
            <p className="muted">Aprobado el {formatDate(c.approvedAt)}</p>
          </div>
          <Link className="btn" to={`/certificado/${c.certificateId}`}>
            Ver certificado<span className="visually-hidden"> de {c.courseTitle}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function Orders({ me }: Pick<SpaceData, 'me'>) {
  const [params] = useSearchParams()
  const receipt = params.get('comprobante')
  if (receipt) return <Receipt orderId={receipt} />
  if (me.status === 'error') return <ErrorNotice error={me.error} onRetry={me.retry} />
  if (me.status !== 'ready') return <p role="status">Cargando tus inscripciones…</p>
  const { orders } = me.data
  if (orders.length === 0) return <p>Todavía no tienes inscripciones. Aquí verás la fecha, el monto y el estado de cada una.</p>
  const simulated = coursesConfig.simulatedLogin || orders.some((o) => o.simulated)
  return (
    <>
      {simulated && <p className="notice notice-info">Los pagos de esta versión son simulados: no se cobró dinero.</p>}
      <ul className={space.records}>
        {newestFirst(orders).map((o) => (
          <li key={o.orderId}>
            <div>
              <p className={space.name}>{orderName(o)}</p>
              <p className="muted">
                {formatDate(o.createdAt)} · Orden <span className={space.order}>{o.buyOrder}</span>
              </p>
              {o.listClp !== undefined && o.listClp > o.totalClp && (
                <p className="muted">Por separado {formatClp(o.listClp)}: ahorraste {formatClp(o.listClp - o.totalClp)}</p>
              )}
            </div>
            <span className={ORDER_STATUS[o.status]?.badge ?? 'badge'}>{ORDER_STATUS[o.status]?.label ?? o.status}</span>
            <strong className={space.figure}>{formatClp(o.totalClp)}</strong>
            <ReceiptActions order={o} />
          </li>
        ))}
      </ul>
      <p className={space.after}>
        ¿Algo no calza con tu pago? <Link to="/contacto">Escríbenos</Link> con el número de orden.
      </p>
    </>
  )
}

export function Account({ me }: Pick<SpaceData, 'me'>) {
  return (
    <>
      {me.status === 'loading' && <p role="status">Cargando tus datos…</p>}
      {me.status === 'error' && <ErrorNotice error={me.error} onRetry={me.retry} />}
      {me.status === 'ready' && (
        <section className="card" aria-labelledby="datos">
          <h2 id="datos">Mis datos</h2>
          <dl className={space.facts}>
            <div>
              <dt>Nombre</dt>
              <dd>{me.data.user.name}</dd>
            </div>
            <div>
              <dt>Correo</dt>
              <dd>{me.data.user.email}</dd>
            </div>
            <div>
              <dt>Cuenta creada</dt>
              <dd>{formatDate(me.data.user.createdAt)}</dd>
            </div>
          </dl>
          <p className="muted">Vienen de la cuenta con la que ingresas.</p>
        </section>
      )}
      <ThemeField />
    </>
  )
}
