import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { getCertification } from '../certifications'
import { buildSignInUrl, simulatedSignIn } from './auth'
import { bundlePath, parseCourses } from './bundles'
import { coursesConfig } from './config'
import CourseCards from './CourseCards'
import styles from './courses.module.css'
import { formatDate } from './format'
import { outlineOf, outlines } from './outlines'
import { safeReturnPath, useToken } from './session'
import SignInButtons from './SignInButtons'
import type { VerifyResponse } from './types'
import { ErrorNotice } from './ui'
import { useApi } from './useApi'

export function Cursos() {
  const token = useToken()
  return (
    <div className="stack">
      <h1>Cursos</h1>
      <p className="lead">Clases con ejemplos y casos para avanzar a tu ritmo, con cuestionarios y una evaluación final. En los cursos de certificación, es un simulador del examen.</p>
      {token && (
        <p>
          <Link className="btn" to="/mi-espacio">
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

export function Ingresar() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const returnTo = safeReturnPath(params.get('volver'))
  const [error, setError] = useState<string | null>(
    params.has('error') ? 'No se pudo completar el ingreso. Inténtalo de nuevo.' : null,
  )
  const [busy, setBusy] = useState(false)

  // Back from the provider, the browser may show this page as it was left, with its buttons disabled.
  useEffect(() => {
    const restored = (e: PageTransitionEvent) => e.persisted && setBusy(false)
    window.addEventListener('pageshow', restored)
    return () => window.removeEventListener('pageshow', restored)
  }, [])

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
          <p>Usa tu cuenta de Google (Gmail) o de Microsoft (Outlook, Hotmail). No necesitas crear otra clave.</p>
          <SignInButtons
            disabled={busy}
            onChoose={(provider) => run(async () => window.location.assign(await buildSignInUrl(cognito, returnTo, provider)))}
          />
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
        <p className="notice">El ingreso aún no está disponible. Mientras tanto puedes revisar los cursos y probar la demo.</p>
      )}
    </div>
  )
}

/** Failure states of the payment return. The enrolment itself is only ever read from the API. */
const PAYMENT_STATES: Record<string, { title: string; text: string; retry: boolean }> = {
  rejected: {
    title: 'El pago fue rechazado',
    text: 'No se abrió el acceso. Puedes intentarlo otra vez o usar otra tarjeta.',
    retry: true,
  },
  aborted: { title: 'Pago cancelado', text: 'Saliste del pago antes de terminar. No se abrió el acceso.', retry: true },
  timeout: {
    title: 'Se acabó el tiempo para pagar',
    text: 'No se abrió el acceso. Puedes iniciar el pago otra vez.',
    retry: true,
  },
  pending_confirmation: {
    title: 'Estamos confirmando tu pago',
    text: 'No pagues de nuevo. Revisa Mi espacio en unos minutos: tu inscripción aparecerá ahí cuando el pago quede aprobado.',
    retry: false,
  },
}
const UNKNOWN_PAYMENT = {
  title: 'No pudimos confirmar el resultado del pago',
  text: 'Antes de pagar otra vez, revisa Mi espacio y el movimiento en tu banco.',
  retry: false,
}

export function CompraResultado() {
  const [params] = useSearchParams()
  const estado = params.get('estado') ?? ''
  const state = Object.hasOwn(PAYMENT_STATES, estado) ? PAYMENT_STATES[estado] : UNKNOWN_PAYMENT
  const outline = outlineOf(params.get('curso') ?? '')
  const cert = getCertification(params.get('certificacion') ?? '')
  const bundle = parseCourses(params.get('paquete'), outlines.map((o) => o.courseId))
  const back = outline
    ? { to: `/cursos/${outline.courseId}`, label: 'Volver al curso' }
    : cert
      ? { to: `/certificaciones/${cert.id}`, label: 'Volver a las pruebas' }
      : bundle.length > 0
        ? { to: bundlePath(bundle), label: 'Volver al paquete' }
        : { to: '/cursos', label: 'Ver los cursos' }
  return (
    <div className="stack narrow">
      <h1>{state.title}</h1>
      <p>{state.text}</p>
      <div className="row">
        {state.retry && (
          <Link className="btn btn-primary" to={back.to}>
            {back.label}
          </Link>
        )}
        <Link className={state.retry ? 'btn' : 'btn btn-primary'} to="/mi-espacio">
          Ver mis cursos
        </Link>
      </div>
    </div>
  )
}

/** Off: they are estimated study hours, and a certificate with them could pass for contact hours that PMI accepts. */
const HOURS_ON_CERTIFICATE: boolean = false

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
              {HOURS_ON_CERTIFICATE && `${state.data.hours} horas. `}Aprobado el {formatDate(state.data.approvedAt)}.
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
