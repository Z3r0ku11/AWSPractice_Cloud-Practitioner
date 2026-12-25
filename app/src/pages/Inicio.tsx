import { Link } from 'react-router-dom'
import Catalog from '../components/Catalog'
import CoursePicker from '../components/CoursePicker'
import Demo, { type DemoOffer } from '../components/Demo'
import CourseCards from '../courses/CourseCards'
import { outlines } from '../courses/outlines'
import styles from './Inicio.module.css'

const DEMOS: readonly DemoOffer[] = [
  ...outlines.map((o) => ({
    id: o.courseId,
    label: o.exam,
    next: { to: `/cursos/${o.courseId}`, label: `Conocer el curso ${o.exam}` },
  })),
  { id: 'clf-c02', label: 'AWS', next: { to: '/certificaciones/clf-c02', label: 'Ver las pruebas CLF-C02' } },
]

const STEPS = [
  {
    title: 'Avanza en clases breves',
    text: 'Entras cuando puedes, sin horarios. Tu avance queda guardado y sigues donde quedaste.',
  },
  {
    title: 'Comprueba lo aprendido',
    text: 'Al cerrar cada módulo respondes un cuestionario. Cada respuesta trae su explicación.',
  },
  {
    title: 'Ensaya con el simulador',
    text: 'Respondes con reloj la misma cantidad de preguntas que tu examen, y revisas dónde te falta reforzar.',
  },
]

const goToDemo = () => {
  const demo = document.getElementById('demo')
  demo?.scrollIntoView()
  demo?.focus({ preventScroll: true })
}

export default function Inicio() {
  return (
    <>
      <section className={`ink ${styles.hero}`}>
        <div className={`${styles.wrap} ${styles.heroGrid}`}>
          <div>
            <h1>El curso que te prepara para certificarte</h1>
            <p className={styles.heroText}>
              PMP, CAPM y Scrum Master en español, en clases breves y a tu ritmo. Cada curso termina con un simulador para
              que llegues al examen con práctica.
            </p>
            <div className="row">
              <Link className="btn btn-primary" to="/cursos">
                Elegir mi curso
              </Link>
              <button type="button" className="btn" onClick={goToDemo}>
                Probar 3 preguntas gratis
              </button>
            </div>
          </div>
          <CoursePicker />
        </div>
      </section>

      <section aria-labelledby="cursos" className={`${styles.wrap} ${styles.section}`}>
        <h2 id="cursos">Cursos de preparación</h2>
        <p className="lead">Clases breves, cuestionarios por módulo y simulador, todo en un mismo curso.</p>
        <CourseCards />
      </section>

      <section aria-labelledby="como" className={styles.band}>
        <div className={`${styles.wrap} ${styles.section}`}>
          <h2 id="como">Cómo se estudia aquí</h2>
          <ol className={styles.steps}>
            {STEPS.map((s) => (
              <li key={s.title}>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className={`${styles.wrap} ${styles.section} ${styles.demo}`}>
        <Demo title="Prueba 3 preguntas gratis" offers={DEMOS} />
      </div>

      <section aria-labelledby="pruebas" className={styles.band}>
        <div className={`${styles.wrap} ${styles.section}`}>
          <h2 id="pruebas">¿Solo quieres practicar?</h2>
          <p className="lead">Las pruebas de práctica también se compran sin curso, para AWS y PMP.</p>
          <Catalog />
        </div>
      </section>

      <section aria-labelledby="contacto" className={`${styles.wrap} ${styles.section} ${styles.contact}`}>
        <div>
          <h2 id="contacto">¿No sabes por cuál empezar?</h2>
          <p className="lead">Cuéntanos tu experiencia y tu meta, y te orientamos.</p>
        </div>
        <Link className="btn btn-primary" to="/contacto">
          Escribirnos
        </Link>
      </section>
    </>
  )
}
