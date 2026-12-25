import { Link } from 'react-router-dom'
import Catalog from '../components/Catalog'
import SampleQuestion from '../components/SampleQuestion'
import CourseCards from '../courses/CourseCards'
import { useCatalogCounts } from '../hooks/useData'
import styles from './Inicio.module.css'

const STEPS: { title: string; text: string; links: { to: string; label: string }[] }[] = [
  {
    title: 'Mide tu nivel',
    text: 'Responde una práctica corta. El panel de cada certificación te muestra en qué dominios fallas más.',
    links: [{ to: '/practica', label: 'Configurar una práctica' }],
  },
  {
    title: 'Estudia lo que te falta',
    text: 'Repasa con resúmenes y tarjetas, o sigue un curso completo con lecciones y cuestionarios.',
    links: [
      { to: '/centro-estudio', label: 'Resúmenes' },
      { to: '/flashcards', label: 'Flashcards' },
      { to: '/formulas-pmp', label: 'Fórmulas PMP' },
    ],
  },
  {
    title: 'Ensaya el examen',
    text: 'Haz un simulacro con reloj y con el peso de cada dominio. Al terminar, revisa cada error.',
    links: [{ to: '/simulacro', label: 'Configurar un simulacro' }],
  },
]

export default function Inicio() {
  const counts = useCatalogCounts()
  const total =
    counts.status === 'ready' ? Object.values(counts.data.certifications).reduce((n, c) => n + c.total, 0) : 0
  return (
    <>
      <section className={`ink ${styles.hero}`}>
        <div className={`${styles.wrap} ${styles.heroGrid}`}>
          <div>
            <h1>Practica el examen antes de rendirlo</h1>
            <p className={styles.heroText}>
              {total > 0 ? `${total.toLocaleString('es-CL')} preguntas` : 'Preguntas'} en español para certificaciones de AWS y
              PMP, cada una con su explicación. Practica sin crear una cuenta y, si necesitas más apoyo, toma un curso.
            </p>
            <div className="row">
              <Link className="btn btn-primary" to="/practica">
                Comenzar a practicar
              </Link>
              <Link className="btn" to="/cursos">
                Conocer los cursos
              </Link>
            </div>
          </div>
          <SampleQuestion />
        </div>
      </section>

      <section aria-labelledby="catalogo" className={`${styles.wrap} ${styles.section}`}>
        <h2 id="catalogo">Elige tu certificación</h2>
        <p className="lead">La barra de cada tarjeta muestra cuánto pesa cada dominio en el examen real.</p>
        <Catalog />
      </section>

      <section aria-labelledby="cursos" className={styles.band}>
        <div className={`${styles.wrap} ${styles.section}`}>
          <h2 id="cursos">Cursos de preparación</h2>
          <p className="lead">Lecciones, cuestionarios por módulo y un simulacro final. Avanzas a tu ritmo.</p>
          <CourseCards />
        </div>
      </section>

      <section aria-labelledby="como" className={`${styles.wrap} ${styles.section}`}>
        <h2 id="como">Cómo prepararte aquí</h2>
        <ol className={styles.steps}>
          {STEPS.map((s) => (
            <li key={s.title}>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
              <p className={styles.stepLinks}>
                {s.links.map((l) => (
                  <Link key={l.to} to={l.to}>
                    {l.label}
                  </Link>
                ))}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
