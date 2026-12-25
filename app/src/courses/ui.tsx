import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { signOut } from './auth'
import type { ApiError } from './http'
import { useToken } from './session'
import type { ApiState } from './useApi'

export function ErrorNotice({ error, onRetry }: { error: ApiError; onRetry?: () => void }) {
  return (
    <div role="alert" className="notice notice-bad">
      {error.message}{' '}
      {onRetry && (
        <button type="button" className="btn" onClick={onRetry}>
          Reintentar
        </button>
      )}
    </div>
  )
}

export function SignInLink({ returnTo, children }: { returnTo: string; children: ReactNode }) {
  return (
    <Link className="btn btn-primary" to={`/ingresar?volver=${encodeURIComponent(returnTo)}`}>
      {children}
    </Link>
  )
}

/** Account links shown on top of the campus pages. */
export function AccountBar() {
  return (
    <div className="row">
      <Link to="/campus">Mis cursos</Link>
      <Link to="/cursos">Todos los cursos</Link>
      <button type="button" className="btn" onClick={signOut}>
        Cerrar sesión
      </button>
    </div>
  )
}

/** Only decides what to show. The API is what protects the content: it checks the session and the enrolment. */
export function RequireSession({ title, children }: { title: string; children: ReactNode }) {
  const token = useToken()
  const { pathname, search } = useLocation()
  if (token) return <>{children}</>
  return (
    <div className="stack">
      <h1>{title}</h1>
      <p>Inicia sesión para ver tus cursos.</p>
      <SignInLink returnTo={pathname + search}>Iniciar sesión</SignInLink>
    </div>
  )
}

/** Explains a refused course: no valid enrolment is a normal state, not a failure. */
export function CourseGate({ courseId, error, onRetry }: { courseId: string; error: ApiError; onRetry: () => void }) {
  if (error.code !== 'NO_ACCESS') return <ErrorNotice error={error} onRetry={onRetry} />
  return (
    <>
      <h1>No tienes acceso a este curso</h1>
      <p>El acceso se abre cuando el pago queda aprobado y dura hasta la fecha de tu matrícula.</p>
      <Link className="btn btn-primary" to={`/cursos/${courseId}`}>
        Ver el curso
      </Link>
    </>
  )
}

/** Loading or refused state of a campus page. */
export function Pending({ state, courseId, label }: { state: ApiState<unknown> & { retry: () => void }; courseId: string; label: string }) {
  return (
    <div className="stack">
      <AccountBar />
      {state.status === 'error' ? (
        <CourseGate courseId={courseId} error={state.error} onRetry={state.retry} />
      ) : (
        <p role="status">{label}</p>
      )}
    </div>
  )
}
