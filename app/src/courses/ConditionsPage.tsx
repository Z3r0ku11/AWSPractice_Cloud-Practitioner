import { Link } from 'react-router-dom'
import PagePanel from '../components/PagePanel'
import { formatDate } from './format'
import { PRACTICE_DAYS } from './outlines'
import { NO_REFUND, NO_WITHDRAWAL, OTHER_RIGHTS, WITHDRAWAL_VERSION } from './withdrawal'

/** Conditions of every purchase. The notice before paying links here. */
export function Condiciones() {
  return (
    <div className="stack">
      <PagePanel title="Condiciones de inscripción" back={{ to: '/cursos', label: 'Todos los cursos' }}>
        <p className="lead">Lo que vale para los cursos y para las pruebas de práctica.</p>
      </PagePanel>
      <section aria-labelledby="retracto">
        <h2 id="retracto">Sin derecho a retracto</h2>
        <p>
          <strong>{NO_WITHDRAWAL}</strong> {NO_REFUND} Te lo avisamos junto al valor y te pedimos aceptarlo antes de pagar.
        </p>
        <p>{OTHER_RIGHTS}</p>
      </section>
      <section aria-labelledby="acceso">
        <h2 id="acceso">Qué incluye tu inscripción</h2>
        <ul>
          <li>Acceso personal en línea a lo que describe la ficha de cada curso o prueba.</li>
          <li>Los cursos quedan disponibles para siempre. Las pruebas de práctica, solas o incluidas en un curso, duran {PRACTICE_DAYS} días desde tu inscripción.</li>
          <li>El certificado es de este curso. No es una certificación oficial.</li>
          <li>El examen oficial no está incluido: se paga en la entidad que certifica.</li>
        </ul>
      </section>
      <section aria-labelledby="pago">
        <h2 id="pago">Valor y pago</h2>
        <ul>
          <li>Los valores están en pesos chilenos. Pagas el total que ves antes de ir a Webpay.</li>
          <li>El acceso se abre cuando el pago queda aprobado.</li>
          <li>Una oferta vale hasta la fecha que aparece junto al valor y no rebaja inscripciones anteriores.</li>
        </ul>
      </section>
      <section aria-labelledby="ayuda">
        <h2 id="ayuda">¿Un problema con tu inscripción?</h2>
        <p>
          <Link to="/contacto">Escríbenos</Link> con el número de orden, que está en «Mis inscripciones» de Mi espacio.
        </p>
      </section>
      <p className="muted">Condiciones vigentes desde el {formatDate(WITHDRAWAL_VERSION)}.</p>
    </div>
  )
}
