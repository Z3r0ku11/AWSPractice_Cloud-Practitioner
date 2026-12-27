import { Link } from 'react-router-dom'
import { getCertification } from '../certifications'
import { formatDate } from './format'

/** The practice tests of a course are over. The course itself is not. */
export default function PracticeEnded({ certId, until }: { certId: string; until?: string }) {
  const code = getCertification(certId)?.code ?? certId
  return (
    <div className="notice notice-info stack">
      <p>
        {until ? `Tus pruebas de práctica ${code} vencieron el ${formatDate(until)}.` : `Tus pruebas de práctica ${code} no están vigentes.`}{' '}
        El curso sigue disponible: clases, casos, cuestionarios y simulador.
      </p>
      <p>
        <Link to={`/certificaciones/${certId}`}>Volver a comprar las pruebas</Link>
      </p>
    </div>
  )
}
