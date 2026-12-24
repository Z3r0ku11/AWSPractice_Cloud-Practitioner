import { Link } from 'react-router-dom'
import type { CourseOutline } from './outlines'

/** Practice tests of this site that belong to a course. */
export default function PracticeLinks({ outline }: { outline: CourseOutline }) {
  return (
    <section aria-labelledby="pruebas">
      <h2 id="pruebas">Pruebas de práctica</h2>
      {outline.practice.length === 0 ? (
        <p>
          Las pruebas de {outline.exam} están en preparación. El curso incluye sus propios cuestionarios y un simulacro.
        </p>
      ) : (
        <>
          <p>Complementa el curso con el banco de preguntas de este sitio.</p>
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
