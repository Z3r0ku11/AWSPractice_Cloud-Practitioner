import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import PagePanel from '../components/PagePanel'
import SegmentBand from '../components/SegmentBand'
import NotFound from '../pages/NotFound'
import { buildSignInUrl, simulatedSignIn } from './auth'
import { goToPayment } from './checkout'
import { coursesConfig } from './config'
import CourseCards from './CourseCards'
import CourseEmblem from './CourseEmblem'
import styles from './courses.module.css'
import { formatClp, formatDate } from './format'
import { ApiError, request } from './http'
import Markdown from './Markdown'
import { lessonCount, lessonSegments, outlineOf, type CourseOutline } from './outlines'
import PracticeLinks from './PracticeLinks'
import { safeReturnPath, useToken } from './session'
import type { CatalogResponse, CheckoutResponse, Product, VerifyResponse } from './types'
import { ErrorNotice, SignInLink } from './ui'
import { useApi } from './useApi'

export function Cursos() {
  const token = useToken()
  return (
    <div className="stack">
      <h1>Cursos</h1>
      <p className="lead">Prepárate con lecciones, cuestionarios por módulo y un simulacro final. Avanza a tu ritmo.</p>
      {token && (
        <p>
          <Link className="btn" to="/campus">
            Ir a mis cursos
          </Link>
        </p>
      )}
      <section aria-labelledby="lista-cursos">
        <h2 id="lista-cursos">Cursos disponibles</h2>
        <CourseCards />
      </section>
    </div>
  )
}

const messageOf = (e: unknown) => (e instanceof Error ? e.message : 'Ocurrió un error inesperado.')

function BuyBox({ outline, product }: { outline: CourseOutline; product: Product }) {
  const token = useToken()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const page = `/cursos/${outline.courseId}`

  const buy = async () => {
    setBusy(true)
    setError(null)
    try {
      const result = await request<CheckoutResponse>('/api/checkout', {
        method: 'POST',
        body: { productId: product.productId, clientAmount: product.priceClp },
      })
      if (result.kind === 'enrolled') navigate(`/campus/${result.courseId}`)
      else goToPayment(result.url, result.token)
    } catch (e) {
      if (e instanceof ApiError && e.code === 'ALREADY_ENROLLED') {
        navigate(`/campus/${outline.courseId}`)
        return
      }
      setError(messageOf(e))
      setBusy(false)
    }
  }

  return (
    <>
      <p className={styles.price}>{formatClp(product.priceClp)}</p>
      {token ? (
        <button type="button" className="btn btn-primary" onClick={buy} disabled={busy}>
          {busy ? 'Abriendo el pago…' : 'Comprar curso'}
        </button>
      ) : (
        <SignInLink returnTo={page}>Iniciar sesión para comprar</SignInLink>
      )}
      <p className={`muted ${styles.small}`}>Pagas en Webpay. El acceso se abre cuando el pago queda aprobado.</p>
      {error && (
        <p role="alert" className="notice notice-bad">
          {error}
        </p>
      )}
    </>
  )
}

export function CursoFicha() {
  const { courseId = '' } = useParams()
  const outline = outlineOf(courseId)
  const catalog = useApi<CatalogResponse>(outline && coursesConfig.apiUrl ? '/api/catalog' : null)
  if (!outline) return <NotFound />
  const course = catalog.status === 'ready' ? catalog.data.courses.find((c) => c.courseId === outline.courseId) : undefined
  const sample = course?.modules.flatMap((m) => m.lessons).find((l) => l.isSample && l.body)

  return (
    <div className="stack">
      <PagePanel
        title={outline.title}
        back={{ to: '/cursos', label: 'Todos los cursos' }}
        emblem={<CourseEmblem courseId={outline.courseId} />}
      >
        <p className="lead">{outline.summary}</p>
        <SegmentBand label="Lecciones por módulo" unit="lecciones" accent={outline.accent} segments={lessonSegments(outline)} />
      </PagePanel>
      <div className={styles.layout}>
        <div className="stack">
          <section aria-labelledby="temario" className="stack">
            <h2 id="temario">Temario</h2>
            <p className="muted">
              {outline.modules.length} módulos, {lessonCount(outline)} lecciones y un simulacro de{' '}
              {outline.mockExam.questions} preguntas en {outline.mockExam.minutes} minutos.
            </p>
            {course ? (
              course.modules.map((m) => (
                <details key={m.moduleId} className={`card ${styles.module}`}>
                  <summary>{m.title}</summary>
                  <div className={styles.moduleBody}>
                    <ul className={styles.lessons}>
                      {m.lessons.map((l) => (
                        <li key={l.lessonId}>
                          <span>{l.title}</span>
                          <span className="muted">{l.estimatedMinutes} min</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </details>
              ))
            ) : (
              <ol className={`card ${styles.syllabus}`}>
                {outline.modules.map((m) => (
                  <li key={m.title}>
                    {m.title}{' '}
                    <span className="muted">
                      ({m.lessons} {m.lessons === 1 ? 'lección' : 'lecciones'})
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>
          {sample && (
            <section aria-labelledby="muestra">
              <h2 id="muestra">Lección de muestra</h2>
              <details className={`card ${styles.module}`}>
                <summary>{sample.title}</summary>
                <div className={styles.moduleBody}>
                  <Markdown text={sample.body} />
                </div>
              </details>
            </section>
          )}
          <PracticeLinks outline={outline} />
          <section aria-labelledby="avisos">
            <h2 id="avisos">Avisos</h2>
            <ul className={`muted ${styles.small}`}>
              {outline.notices.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </section>
        </div>
        <aside className={`card ${styles.buy}`} aria-label="Inscripción">
          {catalog.status === 'loading' && <p role="status">Cargando precio…</p>}
          {catalog.status === 'error' && <ErrorNotice error={catalog.error} onRetry={catalog.retry} />}
          {(catalog.status === 'idle' || catalog.status === 'ready') &&
            (course?.product?.active ? (
              <BuyBox outline={outline} product={course.product} />
            ) : (
              <p>Inscripciones aún no abiertas.</p>
            ))}
          {course && (
            <ul className={styles.small}>
              <li>{course.accessDays ? `Acceso durante ${course.accessDays} días` : 'Acceso permanente'}</li>
              <li>Duración estimada: {course.durationHours} horas</li>
              <li>{course.certificateType}</li>
            </ul>
          )}
          {course?.contentNotice && <p className={`muted ${styles.small}`}>{course.contentNotice}</p>}
        </aside>
      </div>
    </div>
  )
}

export function Ingresar() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const returnTo = safeReturnPath(params.get('volver'))
  const [error, setError] = useState<string | null>(
    params.has('error') ? 'No se pudo completar el ingreso. Inténtalo de nuevo.' : null,
  )
  const [busy, setBusy] = useState(false)

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(messageOf(e))
      setBusy(false)
    }
  }

  const { cognito, simulatedLogin } = coursesConfig
  return (
    <div className="stack narrow">
      <h1>Iniciar sesión</h1>
      {error && (
        <p role="alert" className="notice notice-bad">
          {error}
        </p>
      )}
      {cognito && (
        <>
          <p>Usa tu cuenta de Google o Microsoft.</p>
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={() => run(async () => window.location.assign(await buildSignInUrl(cognito, returnTo)))}
          >
            Continuar
          </button>
        </>
      )}
      {simulatedLogin && (
        <form
          className="card"
          onSubmit={(e) => {
            e.preventDefault()
            const form = new FormData(e.currentTarget)
            void run(async () => {
              await simulatedSignIn(String(form.get('name')), String(form.get('email')))
              navigate(returnTo, { replace: true })
            })
          }}
        >
          <h2>Ingreso simulado</h2>
          <p className="muted">Solo para pruebas en este equipo. No verifica tu identidad.</p>
          <div className="field">
            <label htmlFor="name">Nombre</label>
            <input id="name" name="name" type="text" autoComplete="name" required />
          </div>
          <div className="field">
            <label htmlFor="email">Correo electrónico</label>
            <input id="email" name="email" type="email" autoComplete="email" required />
          </div>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            Ingresar
          </button>
        </form>
      )}
      {!cognito && !simulatedLogin && (
        <p className="notice">El ingreso a los cursos aún no está disponible. Las pruebas de práctica no lo necesitan.</p>
      )}
    </div>
  )
}

/** Failure states of the payment return. The enrolment itself is only ever read from the API. */
const PAYMENT_STATES: Record<string, { title: string; text: string; retry: boolean }> = {
  rejected: {
    title: 'El pago fue rechazado',
    text: 'No se abrió el acceso al curso. Puedes intentarlo otra vez o usar otra tarjeta.',
    retry: true,
  },
  aborted: { title: 'Pago cancelado', text: 'Saliste del pago antes de terminar. No se abrió el acceso al curso.', retry: true },
  timeout: {
    title: 'Se acabó el tiempo para pagar',
    text: 'No se abrió el acceso al curso. Puedes iniciar el pago otra vez.',
    retry: true,
  },
  pending_confirmation: {
    title: 'Estamos confirmando tu pago',
    text: 'No pagues de nuevo. Revisa Mis cursos en unos minutos: el curso aparecerá ahí cuando el pago quede aprobado.',
    retry: false,
  },
}
const UNKNOWN_PAYMENT = {
  title: 'No pudimos confirmar el resultado del pago',
  text: 'Antes de pagar otra vez, revisa Mis cursos y el movimiento en tu banco.',
  retry: false,
}

export function CompraResultado() {
  const [params] = useSearchParams()
  const estado = params.get('estado') ?? ''
  const state = Object.hasOwn(PAYMENT_STATES, estado) ? PAYMENT_STATES[estado] : UNKNOWN_PAYMENT
  const outline = outlineOf(params.get('curso') ?? '')
  return (
    <div className="stack narrow">
      <h1>{state.title}</h1>
      <p>{state.text}</p>
      <div className="row">
        {state.retry && (
          <Link className="btn btn-primary" to={outline ? `/cursos/${outline.courseId}` : '/cursos'}>
            Volver al curso
          </Link>
        )}
        <Link className={state.retry ? 'btn' : 'btn btn-primary'} to="/campus">
          Ver mis cursos
        </Link>
      </div>
    </div>
  )
}

export function Verificar() {
  const { certificateId = '' } = useParams()
  const state = useApi<VerifyResponse>(`/api/verify/${encodeURIComponent(certificateId)}`)
  return (
    <div className="stack narrow">
      <h1>Certificado del curso</h1>
      {state.status === 'loading' && <p role="status">Buscando el certificado…</p>}
      {state.status === 'error' && <ErrorNotice error={state.error} onRetry={state.retry} />}
      {state.status === 'ready' && !state.data.found && (
        <p className="notice notice-bad">No existe un certificado con el código {certificateId}.</p>
      )}
      {state.status === 'ready' && state.data.found && (
        <>
          {state.data.status !== 'VALID' && (
            <p role="alert" className="notice notice-bad">
              Este certificado fue revocado y ya no es válido.
            </p>
          )}
          <section className={`card ${styles.certificate}`} aria-label="Certificado">
            <h2>{state.data.studentName}</h2>
            <p>aprobó el curso</p>
            <p className={styles.price}>{state.data.courseTitle}</p>
            <p>
              {state.data.hours} horas. Aprobado el {formatDate(state.data.approvedAt)}.
            </p>
            <p>
              Código: <strong>{state.data.certificateId}</strong>
            </p>
            <p className={`muted ${styles.small}`}>{state.data.scope}</p>
          </section>
          <button type="button" className="btn" onClick={() => window.print()}>
            Imprimir o guardar como PDF
          </button>
        </>
      )}
    </div>
  )
}
