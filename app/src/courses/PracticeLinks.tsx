import { Link } from 'react-router-dom'
import { useAccess } from './access'
import { formatDate } from './format'
import type { CourseOutline } from './outlines'
import PracticeEnded from './PracticeEnded'

/** Practice tests of this site that belong to a course. */
export default function PracticeLinks({ outline }: { outline: CourseOutline }) {
  const access = useAccess()
  const certId = outline.certificationId
  const until = certId && access.status === 'ready' ? access.practiceUntil[certId] : undefined
  const ended = certId && access.status === 'ready' && !access.practice.includes(certId)
  return (
    <section aria-labelledby="pruebas">
      <h2 id="pruebas">Pruebas de práctica</h2>
      {outline.practice.length === 0 ? (
        <p>
          Los cuestionarios y {outline.ownFinal ? 'la evaluación final' : `el simulador de ${outline.exam}`} están dentro de este curso.
        </p>
      ) : ended ? (
        <PracticeEnded certId={certId} until={until} />
      ) : (
        <>
          <p>
            Complementa el curso con el banco de preguntas de este sitio.
            {until && ` Lo tienes hasta el ${formatDate(until)}.`}
          </p>
          <div className="row">
            {outline.practice.map((p) => (
              <Link key={p.to} className="btn" to={p.to}>
                {p.label}
              </Link>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
