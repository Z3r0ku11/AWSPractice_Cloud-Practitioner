import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getCertification, type CertificationConfig } from '../certifications'
import Demo from '../components/Demo'
import Emblem from '../components/Emblem'
import PagePanel from '../components/PagePanel'
import SegmentBand from '../components/SegmentBand'
import { certBrochures } from '../content/certBrochures'
import { useBankTotal } from '../hooks/useData'
import { bankFigure, bankPhrase, capitalize } from '../lib/format'
import NotFound from '../pages/NotFound'
import { useAccess } from './access'
import styles from './Brochures.module.css'
import { PackageHint } from './BundleCards'
import { coursesConfig } from './config'
import { lessonNumbers, lessonTitle, moduleMinutes } from './courseItems'
import CourseIncludes from './CourseIncludes'
import CourseVideo from './CourseVideo'
import common from './courses.module.css'
import EnrolBox from './EnrolBox'
import { formatDate } from './format'
import { FigureFolder, sampleFigures } from './figures'
import { lessonScreens } from './lessonSteps'
import LessonText from './LessonText'
import {
  lessonCount,
  lessonSegments,
  minutesText,
  outlineOf,
  outlines,
  paceText,
  PMI_MARKS,
  PRACTICE_DAYS,
  REVIEWED,
  rhythmText,
  sessionsText,
  studyText,
  type CourseOutline,
} from './outlines'
import { limitedCount, soldCount } from './practiceCount'
import { PromoHint } from './PromoCards'
import type { CatalogResponse, GuideReference, Lesson } from './types'
import { useApi } from './useApi'
import { useAvailable } from './useAvailable'

interface Fact {
  value: number | string
  label: string
}

/** The big numbers of the brochure. */
function Facts({ facts }: { facts: readonly Fact[] }) {
  return (
    <dl className={styles.facts}>
      {facts.map((f) => (
        <div key={f.label}>
          <dt>{f.label}</dt>
          <dd>{f.value}</dd>
        </div>
      ))}
    </dl>
  )
}

interface SimulatorProps {
  questions: number
  minutes: number | null
  name?: string
  children: ReactNode
}

function Simulator({ questions, minutes, name = 'un simulador', children }: SimulatorProps) {
  return (
    <section aria-labelledby="simulador" className={`ink ${styles.simulator}`}>
      <p className={styles.big} aria-hidden="true">
        {questions}
      </p>
      <div>
        <h2 id="simulador">
          Incluye {name} de {questions} preguntas{minutes === null ? '' : ` en ${minutes} minutos`}
        </h2>
        {children}
      </div>
    </section>
  )
}

const useCatalog = (wanted: boolean) =>
  useApi<CatalogResponse>(wanted && coursesConfig.apiUrl ? '/api/catalog' : null)

/** `items`: classes and workshops. */
const moduleText = (lessons: number, minutes: number, items = lessons) =>
  `${plural(lessons, 'clase', 'clases')}${items > lessons ? ` y ${plural(items - lessons, 'taller', 'talleres')}` : ''}, ${minutesText(minutes)}`

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export function CursoFicha() {
  const { courseId = '' } = useParams()
  const outline = outlineOf(courseId)
  return outline ? <CourseBrochure key={courseId} outline={outline} /> : <NotFound />
}

function CourseBrochure({ outline }: { outline: CourseOutline }) {
  const catalog = useCatalog(true)
  const access = useAccess()
  const bank = useBankTotal(outline.certificationId)
  const { courseId, mockExam, ownFinal } = outline
  const owned = access.status === 'ready' && access.courses.some((c) => c.courseId === courseId)
  const course = catalog.status === 'ready' ? catalog.data.courses.find((c) => c.courseId === courseId) : undefined
  const sample = course?.modules.flatMap((m) => m.lessons).find((l) => l.isSample && l.body)
  const numbers = lessonNumbers(course?.modules ?? [])
  const facts: Fact[] = [
    { value: outline.plan.sessions, label: 'sesiones' },
    { value: lessonCount(outline), label: 'clases' },
    { value: mockExam.questions, label: `preguntas en ${ownFinal ? 'la evaluación final' : 'el simulador'}` },
    ...(bank ? [{ value: bankFigure(bank), label: 'preguntas para practicar' }] : []),
  ]

  return (
    <div className="stack">
      <PagePanel title={outline.title} back={{ to: '/cursos', label: 'Todos los cursos' }} emblem={<Emblem id={courseId} />}>
        <p className="lead">{outline.summary}</p>
        <p className={styles.rhythm}>{rhythmText(outline)}</p>
        <p>
          <strong>{sessionsText(outline)}.</strong> {studyText(outline)}.
        </p>
        <p>{outline.method}</p>
        <p>
          Contenido revisado en {REVIEWED}. Sigue {outline.basis}.
        </p>
        <p className={styles.pace}>A tu ritmo. {paceText(outline)}: entras cuando puedes y sigues donde quedaste.</p>
        <Facts facts={facts} />
      </PagePanel>
      <div className={common.layout}>
        <div className={`stack ${styles.body}`}>
          <CourseVideo courseId={courseId} courseTitle={outline.title} />
          <section aria-labelledby="aprender">
            <h2 id="aprender">Qué aprenderás</h2>
            <ul className={styles.learn}>
              {outline.learn.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </section>
          {outline.needs && (
            <section aria-labelledby="necesitas">
              <h2 id="necesitas">Qué necesitas</h2>
              <p>{outline.needs}</p>
            </section>
          )}
          <CourseIncludes outline={outline} bank={bank} />
          <section aria-labelledby="temario" className="stack">
            <h2 id="temario">Temario</h2>
            <SegmentBand label="Clases por módulo" unit="clases" accent={outline.accent} segments={lessonSegments(outline)} />
            {course ? (
              course.modules.map((m) => (
                <details key={m.moduleId} className={`card ${common.module}`}>
                  <summary>
                    <span>
                      {m.title}{' '}
                      <span className={`muted ${common.meta}`}>
                        {moduleText(m.lessons.filter((l) => numbers.has(l.lessonId)).length, moduleMinutes(m), m.lessons.length)}
                      </span>
                    </span>
                  </summary>
                  <div className={common.moduleBody}>
                    <ul className={common.lessons}>
                      {m.lessons.map((l) => (
                        <li key={l.lessonId}>
                          <span>
                            {numbers.has(l.lessonId) && `${numbers.get(l.lessonId)}. `}
                            {lessonTitle(l.title)}
                          </span>
                          <span className="muted">{l.estimatedMinutes} min</span>
                          {outline.topics?.[l.lessonId] && (
                            <ul className={`muted ${common.topics}`}>
                              {outline.topics[l.lessonId].map((t) => (
                                <li key={t}>{t}</li>
                              ))}
                            </ul>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                </details>
              ))
            ) : (
              <ol className={`card ${common.syllabus}`}>
                {outline.modules.map((m) => (
                  <li key={m.title}>
                    {m.title} <span className="muted">({moduleText(m.lessons, m.minutes)})</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
          {course && <GuideReferences outline={outline} lessons={course.modules.flatMap((m) => m.lessons)} />}
          <Simulator questions={mockExam.questions} minutes={mockExam.minutes} name={ownFinal ? 'una evaluación final' : undefined}>
            <p>
              {ownFinal
                ? 'Respondes con reloj preguntas de los temas del curso, y al terminar ves la explicación de cada una.'
                : 'Ensayas con reloj, como el día del examen, y al terminar ves la explicación de cada pregunta.'}
              {bank !== null && ` Aparte del simulador, el curso incluye ${bankPhrase(bank)} por tema.`}
            </p>
          </Simulator>
          {sample && (
            <section aria-labelledby="muestra">
              <h2 id="muestra">Prueba una clase</h2>
              <details className={`card ${common.module}`}>
                <summary>{lessonTitle(sample.title)}</summary>
                <div className={common.moduleBody}>
                  <FigureFolder value={sampleFigures(courseId)}>
                    {lessonScreens(sample.body).screens.map((s, i) => (
                      <LessonText key={i} parts={s.parts} />
                    ))}
                  </FigureFolder>
                </div>
              </details>
            </section>
          )}
          <Demo title="Prueba 3 preguntas" offers={[{ id: courseId, label: outline.exam }]} />
          <Notices notices={outline.notices} />
        </div>
        <aside className={`card ${common.buy} ${styles.enrol}`} aria-label="Inscripción">
          <h2>Inscríbete en el curso</h2>
          <EnrolBox
            catalog={catalog}
            product={course?.product}
            promo={catalog.status === 'ready' ? catalog.data.promo : null}
            page={`/cursos/${courseId}`}
            home={`/campus/${courseId}`}
            owned={owned}
            buyLabel="Inscribirme en el curso"
            ownedText="Ya estás inscrito en este curso."
            term={`El curso queda disponible para siempre${outline.certificationId ? `. Sus pruebas de práctica, ${PRACTICE_DAYS} días desde tu inscripción` : ''}.`}
          />
          {!owned && course?.product?.active && catalog.status === 'ready' && <TogetherHint catalog={catalog.data} courseId={courseId} />}
          <ul className={common.small}>
            <li>
              <strong>{rhythmText(outline)}</strong>
            </li>
            {course?.personalPlan && <li>Tu propio calendario: eliges los días y el tiempo</li>}
            {outline.certificationId && <li>Pruebas de práctica por {PRACTICE_DAYS} días desde tu inscripción</li>}
          </ul>
          {outline.certificationId && (
            <p className={common.small}>
              <Link to={`/certificaciones/${outline.certificationId}`}>Quiero solo las pruebas de práctica</Link>
            </p>
          )}
          {outline.practiceSold && (
            <p className={common.small}>
              <Link to={`/certificaciones/${outline.practiceSold}`}>
                Pruebas de práctica {getCertification(outline.practiceSold)?.code}: van aparte
              </Link>
            </p>
          )}
          {course?.contentNotice && <p className={`muted ${common.small}`}>{course.contentNotice}</p>}
        </aside>
      </div>
    </div>
  )
}

/** What this person saves by buying the course with others. */
function TogetherHint({ catalog, courseId }: { catalog: CatalogResponse; courseId: string }) {
  const available = useAvailable(catalog).length
  return catalog.promo ? (
    <PromoHint promo={catalog.promo} courseId={courseId} available={available} />
  ) : (
    <PackageHint sale={catalog.bundles} courseId={courseId} />
  )
}

const GUIDES = [
  { field: 'pmbok8', name: 'el PMBOK 8', note: 'con la sección y la página exactas de la edición en inglés. El libro no se incluye' },
  { field: 'scrumGuide', name: 'la Guía de Scrum', note: 'con la sección y la página exactas de la versión en español de 2020, que es gratuita' },
  {
    field: 'references',
    name: 'la bibliografía oficial',
    note: 'con la sección y la página exactas (PMBOK 8 en inglés, los demás documentos en español). Los libros no se incluyen',
  },
] as const

/** The documents of AWS are public web pages, most of them without page numbers. */
const AWS_GUIDE = {
  field: 'references',
  name: 'la guía del examen y la documentación de AWS',
  note: 'con enlaces a páginas gratuitas de AWS',
} as const

const IA_GUIDE = {
  field: 'references',
  name: 'la documentación oficial',
  note: 'con enlaces a las páginas públicas de cada herramienta',
} as const

const DOCUMENTS: Record<string, string> = {
  'guia-saa-c03': 'Guía del examen SAA-C03',
  'temario-2023': 'Temario CAPM',
  'pmbok7-estandar': 'PMBOK 7, El Estándar',
  'pmbok7-guia': 'PMBOK 7, La Guía',
  'pmbok8-estandar': 'PMBOK 8, El Estándar',
  'pmbok8-guia': 'PMBOK 8, La Guía',
  'guia-practica-agil-2017': 'Guía práctica de Ágil',
}

/** The PMBOK numbers its appendixes X1, X2…, the Agile guide its annexes A1, A2…, and the guides of AWS their tasks. */
function sectionText(section: string, document?: string): string {
  if (/^\d/.test(section)) return `${document?.startsWith('guia-saa') ? 'tarea' : 'sección'} ${section}`
  if (/^[XA]\d/.test(section)) return `${section.startsWith('X') ? 'apéndice' : 'anexo'} ${section}`
  return section
}

function referenceText({ name, part, document, section, page }: GuideReference): string {
  if (document === 'Documentación oficial' && !section) return name
  const book = document ? (DOCUMENTS[document] ?? document) : part && (part === 'guia' ? 'La Guía' : 'El Estándar')
  // The sections of the exam outline are its domains and tasks, and the Scrum Guide has no numbers: the name may say it already.
  const place = !section || section === name || document?.startsWith('temario') ? '' : !book ? section : sectionText(section, document)
  const where = [book, place, page && `p. ${page}`].filter(Boolean).join(', ')
  return where ? `${name}: ${where}` : name
}

/** The course says where the official guide covers each topic: the total, and those of one topic as an example. */
function GuideReferences({ outline, lessons }: { outline: CourseOutline; lessons: readonly Lesson[] }) {
  const guide = (outline.accent === 'aws' ? [AWS_GUIDE] : outline.accent === 'ia' ? [IA_GUIDE] : GUIDES).find((g) => lessons.some((l) => l[g.field]?.length))
  if (!guide) return null
  const lesson = lessons.find((l) => l[guide.field]?.length)
  const references = lesson?.[guide.field] ?? []
  const total = lessons.reduce((n, l) => n + (l[guide.field]?.length ?? 0), 0)
  return (
    <section aria-labelledby="referencias">
      <h2 id="referencias">Sabes dónde profundizar en {guide.name}</h2>
      <p>
        Las clases traen {plural(total, 'referencia', 'referencias')} {guide.note}. Así se ve un tema de la clase «{lessonTitle(lesson?.title ?? '')}»:
      </p>
      <aside className={common.reference} aria-label={`En ${guide.name}`}>
        <p>
          <strong>En {guide.name}</strong>
        </p>
        <ul>
          {references
            .filter((r) => r.topic === references[0].topic)
            .map((r) => (
              <li key={referenceText(r)}>
                {r.url?.startsWith('https://') ? (
                  <a href={r.url} target="_blank" rel="noopener noreferrer">
                    {referenceText(r)}
                    <span className="visually-hidden"> (se abre en otra pestaña)</span>
                  </a>
                ) : (
                  referenceText(r)
                )}
              </li>
            ))}
        </ul>
      </aside>
    </section>
  )
}

export function CertificacionFicha() {
  const { certId = '' } = useParams()
  const cert = getCertification(certId)
  return cert ? <PracticeBrochure key={certId} cert={cert} /> : <NotFound />
}

const PRACTICE_NOTICES = {
  AWS: ['Pruebas independientes: no están afiliadas a Amazon Web Services ni cuentan con su aprobación.'],
  PMI: ['Pruebas independientes: no están afiliadas a PMI ni cuentan con su aprobación.', PMI_MARKS],
} as const

function PracticeBrochure({ cert }: { cert: CertificationConfig }) {
  const total = useBankTotal(cert.id)
  const catalog = useCatalog(true)
  const bank = soldCount(catalog, cert.id, total)
  const limited = limitedCount(catalog, cert.id) !== undefined
  const access = useAccess()
  const text = certBrochures[cert.id]
  const course = outlines.find((o) => o.certificationId === cert.id)
  const separate = outlines.find((o) => o.practiceSold === cert.id)
  const product =
    catalog.status === 'ready' ? catalog.data.practice?.find((p) => p.certificationId === cert.id)?.product : undefined
  const questions = cert.exam?.questionCount ?? null
  const owned = access.status === 'ready' && access.practice.includes(cert.id)
  const until = access.status === 'ready' ? access.practiceUntil[cert.id] : undefined
  const facts: Fact[] = [
    ...(bank ? [{ value: bankFigure(bank), label: limited ? 'preguntas en total' : 'preguntas para practicar' }] : []),
    ...(questions && !limited ? [{ value: questions, label: 'preguntas en el simulador' }] : []),
    { value: cert.domains.length, label: 'dominios del examen' },
  ]
  return (
    <div className="stack">
      <PagePanel
        title={`Pruebas de práctica ${cert.code}`}
        back={{ to: '/certificaciones', label: 'Todas las certificaciones' }}
        emblem={<Emblem id={cert.id} />}
      >
        <p className="lead">
          {cert.name}. {text.summary}
        </p>
        <Facts facts={facts} />
      </PagePanel>
      <div className={common.layout}>
        <div className={`stack ${styles.body}`}>
          <p className="lead">{text.forWhom}</p>
          <section aria-labelledby="dominios" className="stack">
            <h2 id="dominios">Qué se evalúa</h2>
            <SegmentBand
              label="Peso de cada dominio en el examen"
              unit="%"
              accent={cert.accent}
              segments={cert.domains.map((d) => ({ name: d.name, value: d.weightPercent }))}
            />
            <ul className={`card ${common.lessons} ${styles.domains}`}>
              {cert.domains.map((d) => (
                <li key={d.id}>
                  <span>{d.name}</span>
                  <strong>{d.weightPercent} %</strong>
                </li>
              ))}
            </ul>
          </section>
          {questions !== null && (
            <Simulator questions={questions} minutes={cert.exam?.durationMinutes ?? null}>
              <p>Reparte las preguntas según el peso real de cada dominio. Al terminar revisas cada error con su explicación.</p>
            </Simulator>
          )}
          <Demo title="Prueba 3 preguntas" offers={[{ id: cert.id, label: cert.code }]} />
          <Notices
            notices={[...PRACTICE_NOTICES[cert.vendor], 'Preguntas originales al estilo del examen. No provienen del examen real.']}
          />
        </div>
        <aside className={`card ${common.buy} ${styles.enrol}`} aria-label="Inscripción">
          <h2>Inscríbete solo en las pruebas</h2>
          {!owned && until && <p>Tu acceso a estas pruebas venció el {formatDate(until)}. Puedes renovarlo.</p>}
          <EnrolBox
            catalog={catalog}
            product={product}
            promo={catalog.status === 'ready' ? catalog.data.promo : null}
            page={`/certificaciones/${cert.id}`}
            home={`/panel/${cert.id}`}
            owned={owned}
            buyLabel="Inscribirme en las pruebas"
            ownedText={`Ya tienes acceso a estas pruebas${until ? ` hasta el ${formatDate(until)}` : ''}.`}
            term={`Disponibles por ${PRACTICE_DAYS} días desde tu inscripción.`}
          />
          <ul className={common.small}>
            {bank !== null && <li>{limited ? `${bank} preguntas en total, las mismas en la práctica y el simulador` : capitalize(bankPhrase(bank))}</li>}
            <li>Práctica por dominio con explicación</li>
            <li>Simulador{questions === null ? '' : ` de ${questions} preguntas`}</li>
            <li>Resúmenes y flashcards</li>
            <li>Panel con tu avance por dominio</li>
            <li>Disponibles por {PRACTICE_DAYS} días desde tu inscripción</li>
          </ul>
          {course && (
            <p>
              <Link to={`/cursos/${course.courseId}`}>{limited ? `El curso ${course.exam} incluye el banco completo` : `El curso ${course.exam} ya incluye estas pruebas`}</Link>
            </p>
          )}
          {separate && (
            <p>
              ¿Prefieres clases? <Link to={`/cursos/${separate.courseId}`}>Conoce el curso {separate.exam}</Link>. Va aparte.
            </p>
          )}
        </aside>
      </div>
    </div>
  )
}

function Notices({ notices }: { notices: readonly string[] }) {
  return (
    <section aria-labelledby="avisos">
      <h2 id="avisos">Avisos</h2>
      <ul className={`muted ${common.small}`}>
        {notices.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </section>
  )
}
