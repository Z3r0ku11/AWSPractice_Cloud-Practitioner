import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { getCertification } from '../certifications'
import { SPACE, SPACE_PAGES } from '../components/navigation'
import { useAccess } from './access'
import { formatDate, formatRatio } from './format'
import space from './MySpace.module.css'
import { daysLeft, EXPIRY_NOTICE_DAYS, newestFirst, ORDER_STATUS, orderName, recentPending, type SpaceData } from './spaceData'
import { Grades } from './SpaceGrades'
import { CourseList, PracticeList } from './SpaceLearning'
import SpaceMenu from './SpaceMenu'
import { Account, Certificates, Orders } from './SpaceRecords'
import type { DashboardResponse, GradesResponse, MeResponse } from './types'
import { ErrorNotice, RequireSession } from './ui'
import { useApi } from './useApi'

export function MiEspacio() {
  return (
    <RequireSession title="Mi espacio">
      <MySpace />
    </RequireSession>
  )
}

const SECTIONS: Record<string, { lead: string; content: (data: SpaceData) => ReactNode }> = {
  '': { lead: 'Lo que sigue y lo último de tu cuenta. Solo tú puedes ver esta página.', content: (d) => <Summary {...d} /> },
  cursos: { lead: 'Tu avance y lo que sigue en cada curso.', content: (d) => <CourseList {...d} /> },
  pruebas: { lead: 'Práctica y simulacros de tus certificaciones.', content: (d) => <PracticeList {...d} /> },
  calificaciones: { lead: 'Tus cuestionarios y evaluaciones entregados en los cursos.', content: (d) => <Grades {...d} /> },
  certificados: { lead: 'Uno por cada curso que apruebas.', content: (d) => <Certificates {...d} /> },
  compras: { lead: 'Fecha, monto y estado de cada inscripción.', content: (d) => <Orders {...d} /> },
  cuenta: { lead: 'Tus datos y el aspecto del sitio.', content: (d) => <Account {...d} /> },
}

/** The private area of each person: a menu and one screen per section. The data is asked for once and shared by all of them. */
function MySpace() {
  const { section = '' } = useParams()
  const [params] = useSearchParams()
  const access = useAccess()
  const me = useApi<MeResponse>('/api/me')
  const board = useApi<DashboardResponse>('/api/campus/dashboard')
  const grades = useApi<GradesResponse>('/api/me/grades')
  const heading = useRef<HTMLHeadingElement>(null)
  const receipt = params.get('comprobante')
  const view = `${section}/${receipt ?? ''}`
  const shown = useRef(view)

  // The menu stays in place, so a change of section, or a receipt, is announced by moving the focus to its title.
  useEffect(() => {
    if (shown.current === view) return
    shown.current = view
    heading.current?.focus({ preventScroll: true })
  }, [view])

  const page = SPACE_PAGES.find((p) => p.section === section)
  if (!page) return <Navigate to={SPACE} replace />
  const { lead, content } = SECTIONS[section]
  // The address alone proves nothing: the latest order has to be paid.
  const bought = params.get('compra') === 'ok' && me.status === 'ready' && newestFirst(me.data.orders)[0]?.status === 'PAID'
  return (
    <div className={space.portal}>
      <SpaceMenu user={me.status === 'ready' ? me.data.user : null} current={page} />
      <div className="stack">
        <header>
          <h1 ref={heading} tabIndex={-1} className={space.title}>
            {section === '' ? 'Mi espacio' : page.label}
          </h1>
          <p className={`lead ${space.lead}`}>
            {section === '' && me.status === 'ready' && `Hola, ${me.data.user.name}. `}
            {lead}
          </p>
        </header>
        {bought && (
          <p role="status" className="notice notice-ok">
            Tu inscripción quedó confirmada. Ya puedes empezar tus cursos.
          </p>
        )}
        {content({ access, me, board, grades })}
      </div>
    </div>
  )
}

function Summary({ access, me, board, grades }: SpaceData) {
  const [now] = useState(() => Date.now())
  const empty = board.status === 'ready' && board.data.courses.length === 0
  const noTests = access.status === 'ready' && Object.keys(access.practiceUntil).length === 0
  return (
    <>
      <Notices access={access} me={me} now={now} />
      {empty && noTests && (
        <section>
          <h2>Empieza por un curso</h2>
          <p>Todavía no tienes cursos ni pruebas. Si acabas de inscribirte, espera unos minutos y actualiza esta página.</p>
          <Link className="btn btn-primary" to="/cursos">
            Ver cursos disponibles
          </Link>
        </section>
      )}
      {!empty && <CourseList board={board} grades={grades} brief />}
      {empty && access.status === 'ready' && !noTests && <PracticeList access={access} />}
      {access.status === 'error' && <ErrorNotice error={access.error} onRetry={access.retry} />}
      <Glance access={access} me={me} grades={grades} />
    </>
  )
}

interface Tile {
  section: string
  value: string
  detail: string
}
const FAILED = { value: 'Sin datos', detail: 'No se pudo cargar. Entra para reintentar.' }

/** The latest of each section, as a way in. */
function Glance({ access, me, grades }: Pick<SpaceData, 'access' | 'me' | 'grades'>) {
  const tiles: Tile[] = []
  if (access.status === 'ready' && Object.keys(access.practiceUntil).length > 0) {
    const open = access.practice.length
    const until = access.practice.map((id) => access.practiceUntil[id]).filter(Boolean).sort()[0]
    tiles.push({ section: 'pruebas', value: open === 0 ? 'Vencidas' : `${open} ${open === 1 ? 'disponible' : 'disponibles'}`, detail: until ? `Hasta el ${formatDate(until)}` : 'Puedes renovarlas' })
  }
  if (grades.status === 'error') tiles.push({ section: 'calificaciones', ...FAILED })
  if (grades.status === 'ready' && grades.data.grades.length > 0) {
    const last = grades.data.grades.reduce((a, b) => (b.submittedAt > a.submittedAt ? b : a))
    tiles.push({ section: 'calificaciones', value: formatRatio(last.score), detail: last.title })
  }
  if (me.status === 'error') tiles.push({ section: 'compras', ...FAILED })
  if (me.status === 'ready') {
    const certificates = me.data.certificates.filter((c) => c.status === 'VALID')
    if (certificates.length > 0) tiles.push({ section: 'certificados', value: `${certificates.length}`, detail: certificates[0].courseTitle })
    const [order] = newestFirst(me.data.orders)
    if (order) tiles.push({ section: 'compras', value: ORDER_STATUS[order.status]?.label ?? order.status, detail: orderName(order) })
  }
  if (tiles.length === 0) return null
  return (
    <section aria-labelledby="vistazo">
      <h2 id="vistazo">De un vistazo</h2>
      <ul className={space.glance}>
        {tiles.map(({ section, value, detail }) => (
          <li key={section}>
            <Link to={`${SPACE}/${section}`} className={`card ${space.tile}`}>
              <span className={space.tileLabel}>{SPACE_PAGES.find((p) => p.section === section)?.label}</span>{' '}
              <strong>{value}</strong> <span className="muted">{detail}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Only what needs attention. Nothing to say, nothing shown. */
function Notices({ access, me, now }: Pick<SpaceData, 'access' | 'me'> & { now: number }) {
  const ending =
    access.status === 'ready'
      ? access.practice
          .map((id) => ({ id, until: access.practiceUntil[id] }))
          .filter((p) => p.until && daysLeft(p.until, now) <= EXPIRY_NOTICE_DAYS)
      : []
  const pending = me.status === 'ready' ? recentPending(me.data.orders, now) : []
  if (ending.length + pending.length === 0) return null
  return (
    <section aria-labelledby="importante" className="notice notice-info">
      <h2 id="importante" className={space.noticeTitle}>
        Importante
      </h2>
      <ul>
        {pending.map((o) => (
          <li key={o.orderId}>
            Tu inscripción en {orderName(o)} sigue sin confirmar. Si terminaste el pago, espera unos minutos antes de pagar otra vez.
          </li>
        ))}
        {ending.map(({ id, until }) => (
          <li key={id}>
            Tus pruebas de {getCertification(id)?.code ?? id} vencen el {formatDate(until)}. <Link to={`/practica?cert=${id}`}>Practicar ahora</Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
