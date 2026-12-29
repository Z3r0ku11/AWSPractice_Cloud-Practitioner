import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { certifications } from '../certifications'
import Catalog from '../components/Catalog'
import Demo, { type DemoOffer } from '../components/Demo'
import { coursesConfig } from '../courses/config'
import CourseCards from '../courses/CourseCards'
import CourseCover from '../courses/CourseCover'
import CourseIcon, { type CourseIconName } from '../courses/CourseIcon'
import { AREAS, areaOf, lessonCount, outlineOf, outlines, PRACTICE_DAYS } from '../courses/outlines'
import { soldCount } from '../courses/practiceCount'
import type { CatalogResponse } from '../courses/types'
import { useApi } from '../courses/useApi'
import { NO_REFUND, NO_WITHDRAWAL, OTHER_RIGHTS } from '../courses/withdrawal'
import { useCatalogCounts } from '../hooks/useData'
import { resolveCert } from '../lib/activeBank'
import { bankFigure } from '../lib/format'
import styles from './Inicio.module.css'

const DEMOS: readonly DemoOffer[] = outlines.map((o) => ({
  id: o.courseId,
  label: o.exam,
  next: { to: `/cursos/${o.courseId}`, label: `Conocer el curso ${o.exam}` },
}))

const INCLUDES: readonly { icon: CourseIconName; title: string; text: string }[] = [
  { icon: 'classes', title: 'Clases breves', text: 'Con ejemplos, figuras propias y actividades con su pauta.' },
  { icon: 'case', title: 'Casos prácticos', text: 'Aplicas lo aprendido en situaciones de una empresa ficticia.' },
  { icon: 'quizzes', title: 'Cuestionarios explicados', text: 'Cada respuesta dice por qué es correcta o no.' },
  { icon: 'mockExam', title: 'Una prueba final', text: 'Un simulador con reloj en los cursos de certificación y una evaluación en los de IA.' },
  { icon: 'files', title: 'Material descargable', text: 'Guías, plantillas y resúmenes para usar en tu trabajo.' },
  { icon: 'calendar', title: 'Plan de estudio', text: 'Un calendario sugerido por semanas, para saber qué toca en cada sesión.' },
  { icon: 'forever', title: 'Acceso para siempre', text: 'Las clases y su material no vencen.' },
  { icon: 'certificate', title: 'Certificado del curso', text: 'Lo recibes al aprobar. No reemplaza una certificación oficial.' },
]

const STEPS = [
  { title: 'Elige tu curso', text: 'Revisa el temario, lo que incluye y responde tres preguntas de muestra.' },
  { title: 'Inscríbete', text: 'Ingresas con tu cuenta de Google o Microsoft y completas tu inscripción.' },
  { title: 'Avanza clase a clase', text: 'Entras cuando puedes, sin horarios. Tu avance queda guardado y sigues donde quedaste.' },
  { title: 'Ponte a prueba', text: 'Respondes la prueba final, revisas dónde reforzar y recibes tu certificado al aprobar.' },
]

const PATHS: readonly { need: string; courseId: string }[] = [
  { need: 'Estoy empezando en gestión de proyectos', courseId: 'capm-101' },
  { need: 'Ya dirijo proyectos y quiero la certificación PMP', courseId: 'pmp-201' },
  { need: 'Trabajo, o quiero trabajar, con equipos ágiles', courseId: 'sm-101' },
  { need: 'Quiero entender la nube desde cero', courseId: 'clf-101' },
  { need: 'Conozco AWS y quiero diseñar soluciones', courseId: 'saa-101' },
  { need: 'Quiero conocer la inteligencia artificial en AWS', courseId: 'aif-101' },
  { need: 'Quiero usar la inteligencia artificial en mi trabajo', courseId: 'ia-n1' },
]

const FAQ: readonly { question: string; answer: ReactNode }[] = [
  {
    question: '¿Las clases son en vivo o en video?',
    answer: 'Ninguna de las dos. Son clases escritas, con figuras, ejemplos y actividades, para leer y practicar a tu ritmo en el celular, la tableta o el computador.',
  },
  {
    question: '¿Necesito experiencia previa?',
    answer: 'Depende del curso. Los de nivel inicial parten de cero. En los demás, la ficha dice para quién es y qué conviene saber antes.',
  },
  {
    question: '¿Por cuánto tiempo tengo acceso?',
    answer: `El curso queda disponible para siempre. Las pruebas de práctica, solas o incluidas en un curso, duran ${PRACTICE_DAYS} días desde tu inscripción.`,
  },
  {
    question: '¿El curso incluye el examen de certificación?',
    answer: (
      <>
        No. El examen oficial se inscribe y se paga directamente en la entidad que certifica. Aquí te preparas y ensayas
        con un simulador propio. Los cursos de IA no preparan para una certificación oficial. También podemos guiarte y
        ayudarte en todo el proceso: <Link to="/contacto">escríbenos</Link>.
      </>
    ),
  },
  {
    question: '¿El certificado es oficial?',
    answer: 'Es un certificado de este curso. No lo emiten ni lo respaldan PMI, Scrum.org ni AWS, y no acredita horas de formación ante ellos.',
  },
  {
    question: '¿Puedo arrepentirme y pedir la devolución?',
    answer: (
      <>
        No. {NO_WITHDRAWAL} {NO_REFUND} {OTHER_RIGHTS} Antes de inscribirte puedes revisar el temario y responder tres preguntas
        de muestra. Lee las <Link to="/condiciones">condiciones de inscripción</Link>.
      </>
    ),
  },
  {
    question: '¿Puedo tomar solo las pruebas de práctica?',
    answer: 'Sí, para las certificaciones de AWS y PMP. El curso PMP ya las incluye; en los cursos de AWS van aparte.',
  },
]

const goTo = (id: string) => {
  const section = document.getElementById(id)
  section?.scrollIntoView()
  section?.focus({ preventScroll: true })
}

/** What there is today, added up from the courses and the banks. */
function Figures() {
  const counts = useCatalogCounts()
  const catalog = useApi<CatalogResponse>(coursesConfig.apiUrl ? '/api/catalog' : null)
  /** The whole bank when a course includes it; otherwise, what is sold on its own. */
  const onOffer = (id: string, bank: number) => (outlines.some((o) => o.certificationId === id) ? bank : (soldCount(catalog, id, bank) ?? 0))
  const questions = counts.status === 'ready' ? certifications.reduce((n, c) => n + onOffer(c.id, resolveCert(c, counts.data).activeTotal), 0) : 0
  const figures = [
    { value: outlines.length, label: 'cursos en español' },
    { value: outlines.reduce((n, o) => n + lessonCount(o), 0), label: 'clases a tu ritmo' },
    { value: outlines.reduce((n, o) => n + o.downloads, 0), label: 'recursos descargables' },
    ...(questions ? [{ value: bankFigure(questions), label: 'preguntas de práctica' }] : []),
  ]
  return (
    <section aria-label="El sitio en cifras" className={styles.figures}>
      <dl className={styles.wrap}>
        {figures.map((f) => (
          <div key={f.label}>
            <dt>{f.label}</dt>
            <dd>{f.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default function Inicio() {
  return (
    <>
      <section className={`ink ${styles.hero}`}>
        <div className={`${styles.wrap} ${styles.heroGrid}`}>
          <div>
            <h1>El curso que te prepara para certificarte</h1>
            <p className={styles.heroText}>
              PMP, CAPM, Scrum Master y AWS en español, clase a clase y a tu ritmo, con un simulador para que llegues al
              examen con práctica. Y cursos de inteligencia artificial para usarla en tu trabajo.
            </p>
            <div className="row">
              <button type="button" className="btn btn-primary" onClick={() => goTo('cursos')}>
                Elegir mi curso
              </button>
              <button type="button" className="btn" onClick={() => goTo('demo')}>
                Probar 3 preguntas
              </button>
            </div>
          </div>
          <nav aria-label="Áreas" className={styles.areas}>
            {AREAS.map((a) => (
              <Link key={a.id} to={`/cursos?area=${a.id}`}>
                <CourseCover courseId={a.cover} />
                <span>
                  <strong>{a.name}</strong>
                  {outlines
                    .filter((o) => areaOf(o) === a.id)
                    .map((o) => o.exam.replace(/^IA \d: /, ''))
                    .join(', ')}
                </span>
              </Link>
            ))}
          </nav>
        </div>
      </section>
      <Figures />

      <section id="cursos" tabIndex={-1} aria-labelledby="cursos-titulo" className={`${styles.wrap} ${styles.section}`}>
        <h2 id="cursos-titulo">Cursos</h2>
        <p className="lead">Seis para preparar una certificación y tres de inteligencia artificial, uno por nivel.</p>
        <CourseCards />
      </section>

      <section aria-labelledby="incluye" className={styles.band}>
        <div className={`${styles.wrap} ${styles.section}`}>
          <h2 id="incluye">Qué trae cada curso</h2>
          <ul className={styles.includes}>
            {INCLUDES.map((i) => (
              <li key={i.title}>
                <CourseIcon name={i.icon} />
                <div>
                  <h3>{i.title}</h3>
                  <p>{i.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="como" className={`${styles.wrap} ${styles.section}`}>
        <h2 id="como">Cómo funciona</h2>
        <ol className={styles.steps}>
          {STEPS.map((s) => (
            <li key={s.title}>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="empezar" className={styles.band}>
        <div className={`${styles.wrap} ${styles.section} ${styles.split}`}>
          <div>
            <h2 id="empezar">¿Por cuál empezar?</h2>
            <p className="lead">Busca la frase que más se parece a tu situación.</p>
            <p>
              ¿Sigues con dudas? <Link to="/contacto">Escríbenos</Link> y te orientamos.
            </p>
          </div>
          <ul className={styles.paths}>
            {PATHS.map((p) => (
              <li key={p.courseId}>
                <span>{p.need}</span>
                <Link to={`/cursos/${p.courseId}`}>Curso {outlineOf(p.courseId)?.exam}</Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className={`${styles.wrap} ${styles.section} ${styles.demo}`}>
        <Demo title="Prueba 3 preguntas" offers={DEMOS} />
      </div>

      <section aria-labelledby="pruebas" className={styles.band}>
        <div className={`${styles.wrap} ${styles.section}`}>
          <h2 id="pruebas">¿Solo quieres practicar?</h2>
          <p className="lead">Las pruebas de práctica también están disponibles sin curso, para AWS y PMP.</p>
          <Catalog />
        </div>
      </section>

      <section aria-labelledby="preguntas" className={`${styles.wrap} ${styles.section} ${styles.split}`}>
        <div>
          <h2 id="preguntas">Preguntas frecuentes</h2>
          <p className="lead">¿La tuya no está aquí?</p>
          <Link className="btn" to="/contacto">
            Escribirnos
          </Link>
        </div>
        <div className={styles.faq}>
          {FAQ.map((f) => (
            <details key={f.question}>
              <summary>{f.question}</summary>
              <p>{f.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  )
}
