/**
 * Public outline of each course: titles only. Lessons, questions and answers are paid content and come from the
 * API, never from this repository or the static site.
 */
export interface PracticeLink {
  to: string
  label: string
}

export interface CourseOutline {
  courseId: string
  title: string
  exam: string
  accent: 'pmp' | 'scrum'
  summary: string
  /** What the person will be able to do, in a few lines. */
  learn: readonly string[]
  modules: readonly { title: string; lessons: number }[]
  /** Estimated from the teaching guides, not measured. Not a claim about the training hours that PMI asks for. */
  hours: number
  mockExam: { questions: number; minutes: number }
  notices: readonly string[]
  /** Certification of this site with the matching question bank, if any. */
  certificationId?: string
  /** Practice tests of this site for the course. Empty: the site has no bank for that exam yet. */
  practice: readonly PracticeLink[]
}

export const INDEPENDENCE = 'Cursos independientes, sin afiliación con PMI ni con Scrum.org.'
export const PMI_MARKS = 'PMP, CAPM, PMBOK y PMI son marcas registradas de Project Management Institute, Inc.'

export const outlines: readonly CourseOutline[] = [
  {
    courseId: 'pmp-201',
    title: 'Preparación para el examen PMP',
    exam: 'PMP',
    accent: 'pmp',
    summary: 'Para quienes ya dirigen proyectos y van a rendir el examen vigente desde julio de 2026.',
    learn: [
      'Resolver preguntas situacionales: qué hacer primero y por qué.',
      'Dirigir equipos, conflictos e interesados según el dominio Personas.',
      'Planificar y controlar alcance, tiempo, costo, calidad y riesgos.',
      'Elegir entre un enfoque predictivo, ágil o híbrido.',
      'Relacionar el proyecto con el valor, el cumplimiento y el cambio en la organización.',
    ],
    modules: [
      { title: 'Fundamentos y examen', lessons: 4 },
      { title: 'Personas', lessons: 8 },
      { title: 'Proceso', lessons: 12 },
      { title: 'Entorno de negocio', lessons: 9 },
      { title: 'Tendencias y preparación final', lessons: 2 },
    ],
    hours: 36,
    mockExam: { questions: 180, minutes: 240 },
    notices: [
      'Curso independiente: no está afiliado a PMI ni cuenta con su aprobación o patrocinio.',
      PMI_MARKS,
      'Textos, casos y preguntas originales. Las preguntas no provienen del examen real.',
      'Completar el curso no garantiza aprobar el examen ni que PMI acepte la postulación.',
    ],
    certificationId: 'pmp-2026',
    practice: [
      { to: '/practica?cert=pmp-2026', label: 'Práctica por dominio' },
      { to: '/simulacro?cert=pmp-2026', label: 'Simulacro con reloj' },
      { to: '/flashcards?cert=pmp-2026', label: 'Flashcards' },
      { to: '/formulas-pmp', label: 'Fórmulas PMP' },
    ],
  },
  {
    courseId: 'capm-101',
    title: 'Preparación para el examen CAPM',
    exam: 'CAPM',
    accent: 'pmp',
    summary: 'Para quienes comienzan en gestión de proyectos y buscan su primera certificación de PMI.',
    learn: [
      'Usar con seguridad el vocabulario de la dirección de proyectos.',
      'Armar un plan predictivo: alcance, cronograma, ruta crítica y costos.',
      'Reconocer cuándo conviene un marco ágil y cómo se trabaja en él.',
      'Levantar requisitos y seguirlos con técnicas de análisis del negocio.',
    ],
    modules: [
      { title: 'Bienvenida', lessons: 1 },
      { title: 'Fundamentos y conceptos principales', lessons: 10 },
      { title: 'Metodologías predictivas basadas en planes', lessons: 6 },
      { title: 'Marcos y metodologías ágiles', lessons: 6 },
      { title: 'Marcos del análisis del negocio', lessons: 7 },
      { title: 'Repaso y simulacro', lessons: 1 },
    ],
    hours: 23,
    mockExam: { questions: 150, minutes: 180 },
    notices: [
      'Curso independiente: no está afiliado a PMI ni cuenta con su aprobación.',
      PMI_MARKS,
      'Textos, caso y preguntas originales. Las preguntas no provienen del examen real.',
    ],
    practice: [],
  },
  {
    courseId: 'sm-101',
    title: 'Scrum Master: fundamentos y práctica',
    exam: 'Scrum Master',
    accent: 'scrum',
    summary: 'Para quienes comienzan como Scrum Master o preparan la evaluación PSM I. No exige experiencia previa.',
    learn: [
      'Explicar Scrum con precisión: responsabilidades, eventos y artefactos.',
      'Facilitar los eventos para que cumplan su propósito.',
      'Ayudar al equipo a organizarse y a quitar impedimentos.',
      'Trabajar con el Product Owner sobre el valor del producto.',
      'Responder situaciones reales y prepararte para un examen en inglés.',
    ],
    modules: [
      { title: 'Fundamentos de Scrum', lessons: 4 },
      { title: 'El Scrum Team', lessons: 4 },
      { title: 'Los eventos', lessons: 5 },
      { title: 'Los artefactos y sus compromisos', lessons: 3 },
      { title: 'Desarrollar personas y equipos', lessons: 4 },
      { title: 'Gestionar el producto con agilidad', lessons: 4 },
      { title: 'Scrum en situaciones reales', lessons: 4 },
      { title: 'Preparar el examen', lessons: 3 },
    ],
    hours: 14,
    mockExam: { questions: 80, minutes: 60 },
    notices: [
      'Curso independiente. This training is not affiliated with Advanced Development Methods d/b/a Scrum.org (ADM) and does not constitute an endorsement of any product, service or point of view by ADM.',
      'Scrum.org™, Professional Scrum Master® and PSM I are trademarks and/or registered trademarks of Advanced Development Methods, Inc., d/b/a Scrum.org.',
      'Scrum se describe según la Guía de Scrum (noviembre de 2020), de Ken Schwaber y Jeff Sutherland, disponible en scrumguides.org bajo licencia CC BY-SA 4.0. Los textos, casos y preguntas del curso son explicaciones propias.',
    ],
    practice: [],
  },
]

export const outlineOf = (courseId: string) => outlines.find((o) => o.courseId === courseId)

export const lessonCount = (o: CourseOutline) => o.modules.reduce((n, m) => n + m.lessons, 0)

export const lessonSegments = (o: CourseOutline) => o.modules.map((m) => ({ name: m.title, value: m.lessons }))
