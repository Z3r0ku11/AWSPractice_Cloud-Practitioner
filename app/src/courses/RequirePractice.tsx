import type { ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { getCertification } from '../certifications'
import { useAccess } from './access'
import { formatDate } from './format'
import { outlines } from './outlines'
import { ErrorNotice, SignInLink } from './ui'

function Closed({ children }: { children: ReactNode }) {
  return (
    <div className="stack narrow">
      <h1>Esta sección es para inscritos</h1>
      {children}
    </div>
  )
}

const Offers = () => (
  <div className="row">
    <Link className="btn" to="/cursos">
      Ver los cursos
    </Link>
    <Link className="btn" to="/certificaciones">
      Ver las pruebas de práctica
    </Link>
  </div>
)

/**
 * Opens a practice page to people who bought the tests of its certification: `only`, the one in the address, or any
 * when neither names one.
 */
export default function RequirePractice({ only, children }: { only?: string; children: ReactNode }) {
  const access = useAccess()
  const { pathname, search } = useLocation()
  const params = useParams()
  const certId = only ?? params.certId
  if (access.status === 'loading') return <p role="status">Revisando tu inscripción…</p>
  if (access.status === 'error') return <ErrorNotice error={access.error} onRetry={access.retry} />
  if (access.status !== 'ready') {
    return (
      <Closed>
        <p>La práctica, el simulacro y tu avance se abren al inscribirte en un curso o al comprar las pruebas.</p>
        {access.status === 'signed-out' && (
          <p className="row">
            <SignInLink returnTo={pathname + search}>Ya estoy inscrito: ingresar</SignInLink>
          </p>
        )}
        <p>¿Todavía no? Elige por dónde empezar:</p>
        <Offers />
      </Closed>
    )
  }
  const cert = certId ? getCertification(certId) : undefined
  if (cert && !access.practice.includes(cert.id)) {
    const until = access.practiceUntil[cert.id]
    const course = outlines.find((o) => o.certificationId === cert.id && access.courses.some((c) => c.courseId === o.courseId))
    return (
      <Closed>
        <p>
          {until
            ? `Tus pruebas de ${cert.code} vencieron el ${formatDate(until)}. Tu avance queda guardado en este navegador.`
            : `Tu cuenta no tiene acceso vigente a las pruebas de ${cert.code}.`}
        </p>
        {course && <p>El curso sigue disponible: clases, casos, cuestionarios y simulador.</p>}
        <div className="row">
          {course && (
            <Link className="btn btn-primary" to={`/campus/${course.courseId}`}>
              Ir al curso
            </Link>
          )}
          <Link className={course ? 'btn' : 'btn btn-primary'} to={`/certificaciones/${cert.id}`}>
            Ver las pruebas de {cert.code}
          </Link>
        </div>
      </Closed>
    )
  }
  if (access.practice.length === 0) {
    return (
      <Closed>
        <p>Tu cuenta no incluye pruebas de práctica vigentes. Si tienes un curso, su simulador está dentro del curso.</p>
        <Offers />
      </Closed>
    )
  }
  return <>{children}</>
}
