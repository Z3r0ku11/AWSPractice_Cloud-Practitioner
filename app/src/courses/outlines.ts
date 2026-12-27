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
  /** Exam or guide in force that the content follows, checked on its official page. */
  basis: string
  /** What the person will be able to do, in a few lines. */
  learn: readonly string[]
  modules: readonly { title: string; lessons: number; minutes: number }[]
  /** Topics of each class, for the syllabus. */
  topics?: Readonly<Record<string, readonly string[]>>
  /** How it is studied, and where the quizzes are. */
  method: string
  quizzes: string
  /** Study time of the whole course, breaks apart. Estimated, not measured with students, and never accredited training. */
  hours: number
  /** Shortest and longest class. */
  lessonMinutes: readonly [number, number]
  /** Suggested plan. A session takes up to two hours, or `sessionLength`, but for a longer mock exam. */
  plan: { sessions: number; weeks: number; perWeek: number; sessionLength?: string }
  mockExam: { questions: number; minutes: number }
  notices: readonly string[]
  /** Certification of this site with the matching question bank, if any. */
  certificationId?: string
  /** Practice tests of this site for the course. Empty: the site has no bank for that exam yet. */
  practice: readonly PracticeLink[]
}

/** Practice tests, bought alone or with a course, stay open this many days from the payment. The course itself never expires. */
export const PRACTICE_DAYS = 365

/** Last time that the three courses were checked against the exams in force. */
export const REVIEWED = 'diciembre de 2026'

export const INDEPENDENCE = 'Cursos independientes, sin afiliación con PMI ni con Scrum.org.'
export const PMI_MARKS = 'PMP, CAPM, PMBOK y PMI son marcas registradas de Project Management Institute, Inc.'

/** What each class covers, by its id in the API. */
const PMP_TOPICS: CourseOutline['topics'] = {
  'pmp-201-c01': [
    'Qué es un proyecto y para qué existe',
    'Dirigir proyectos: el rol, las restricciones y el éxito',
    'Portafolios, programas, productos y ciclo de vida',
    'Procesos, dominios y principios: el mapa de la profesión',
    'La organización, su entorno y las partes interesadas',
  ],
  'pmp-201-c02': [
    'El enfoque tradicional o predictivo',
    'La respuesta ágil',
    'Scrum, Kanban y otras prácticas',
    'El enfoque híbrido y cómo elegir',
    'El sistema de entrega de valor',
  ],
  'pmp-201-c03': [
    'La certificación y sus requisitos',
    'Del formulario a la credencial',
    'El examen por dentro',
    'Cómo pensar una pregunta',
    'Tu plan de estudio',
  ],
  'pmp-201-c04': [
    'Alineación con la estrategia',
    'Los requisitos de cumplimiento',
    'El entorno del negocio',
    'Preparar a la organización para el cambio',
    'Mejora continua y liderazgo',
  ],
  'pmp-201-c05': [
    'Valor y plan de beneficios',
    'Evaluar una inversión',
    'Decidir con incertidumbre',
    'Priorizar por valor',
    'Entregar valor por partes',
  ],
  'pmp-201-c06': [
    'Autorizar el proyecto',
    'Definir la metodología',
    'Obtener los requisitos',
    'El alcance en un proyecto predictivo',
    'El alcance en un proyecto ágil',
  ],
  'pmp-201-c07': [
    'Qué es gobernar un proyecto',
    'Actores, umbrales y escalamiento',
    'Gobernar en cada enfoque',
    'El entorno influye en el proyecto',
    'El proyecto influye en el entorno: ética y sostenibilidad',
  ],
  'pmp-201-c08': [
    'Estimar con honestidad',
    'Construir el cronograma',
    'Ganar tiempo sin engañarse',
    'Armar el presupuesto',
    'Recursos y planificación ágil',
  ],
  'pmp-201-c09': [
    'Planificar la calidad',
    'Planificar las adquisiciones',
    'Integrar los planes',
    'Cerrar una fase o un proyecto',
  ],
  'pmp-201-c10': [
    'Formar el equipo',
    'Desarrollar el equipo',
    'Liderar según la situación',
    'Conflictos y negociación',
    'Equipos virtuales y entendimiento compartido',
  ],
  'pmp-201-c11': [
    'Conocer a las partes interesadas',
    'De la resistencia al apoyo',
    'Comunicar para que ocurra algo',
    'Expectativas y entendimiento compartido',
    'Entregar valor',
  ],
  'pmp-201-c12': [
    'Medir con valor ganado',
    'Medir en equipos ágiles',
    'Gestionar los cambios',
    'Resolver incidentes e impedimentos',
    'Artefactos y conocimiento',
  ],
  'pmp-201-c13': [
    'Una caja de herramientas ordenada',
    'Modelos para comprender',
    'Métodos para reunir datos, analizar y decidir',
    'Reuniones que valen la pena',
    'Inteligencia artificial en la dirección de proyectos',
  ],
  'pmp-201-c14': [
    'Incertidumbre, riesgo y planificación',
    'Identificar y describir',
    'Analizar y priorizar',
    'Responder a los riesgos',
    'Vigilar y aprender',
  ],
  'pmp-201-c15': [
    'El curso en una mirada',
    'Un caso para integrar',
    'Estrategia para el examen',
    'Las pruebas de práctica',
  ],
}

const CAPM_TOPICS: CourseOutline['topics'] = {
  'capm-101-c01': [
    'Qué es un proyecto y para qué existe',
    'Proyectos, programas y portafolios',
    'Ciclo de vida, procesos y principios',
    'El vocabulario de la incertidumbre',
    'La ética profesional',
  ],
  'capm-101-c02': [
    'El enfoque tradicional o predictivo',
    'La respuesta ágil',
    'Scrum, Kanban y otros marcos',
    'El enfoque híbrido y cómo elegir',
    'La organización que rodea al proyecto',
  ],
  'capm-101-c03': [
    'La certificación y sus requisitos',
    'Del registro a la credencial',
    'El examen por dentro',
    'Cómo pensar una pregunta',
    'Tu plan de estudio',
  ],
  'capm-101-c04': [
    'Por qué conviene hacerlo',
    'El acta que autoriza',
    'Quién hace qué',
    'Los interesados',
  ],
  'capm-101-c05': [
    'Gestionar y liderar',
    'Inteligencia emocional',
    'Equipos que maduran y conflictos',
    'Pensar en grupo',
    'Reuniones que sirven',
  ],
  'capm-101-c06': [
    'El plan y su orden lógico',
    'El alcance y la EDT',
    'Las dependencias',
    'La ruta crítica y la holgura',
    'Cuando falta tiempo',
  ],
  'capm-101-c07': [
    'Estimar sin adivinar',
    'Personas, materiales y compras',
    'El presupuesto y sus reservas',
    'La calidad se planifica',
    'Los riesgos',
  ],
  'capm-101-c08': [
    'El plan en acción',
    'Integrar y controlar los cambios',
    '¿Está bien? ¿Se acepta?',
    'El valor ganado',
    'Decidir, informar y cerrar',
  ],
  'capm-101-c09': [
    'Planificar por niveles',
    'Historias listas y terminadas',
    'Decidir qué va primero',
    'Estimar y pronosticar',
    'Ver el avance',
  ],
  'capm-101-c10': [
    'El analista y su aporte',
    'Quién es quién',
    'Comunicar para entenderse',
    'Descubrir los requisitos',
    'Clasificar y escribir requisitos',
  ],
  'capm-101-c11': [
    'Dar forma a los requisitos',
    'Seguir la pista',
    'La hoja de ruta y las versiones',
    'El mismo oficio con distinto ritmo',
    'Comprobar y entregar',
  ],
  'capm-101-c12': [
    'El curso en una mirada',
    'Fórmulas de memoria',
    'Conceptos que se confunden',
    'Las pruebas de práctica',
    'El día del examen',
  ],
}

const SM_TOPICS: CourseOutline['topics'] = {
  'sm-101-c01': [
    'Por qué existe la agilidad',
    'Qué es Scrum',
    'El empirismo: ver, revisar y ajustar',
    'Los valores que lo hacen posible',
  ],
  'sm-101-c02': [
    'El Scrum Team como unidad',
    'Los Developers',
    'El Product Owner',
    'El Scrum Master',
  ],
  'sm-101-c03': [
    'El Sprint',
    'La Sprint Planning y sus tres temas',
    'Escribir un buen Sprint Goal',
    'Calcular la capacidad: un ejemplo completo',
  ],
  'sm-101-c04': [
    'La Daily Scrum',
    'La Sprint Review',
    'La Sprint Retrospective',
    'Los cinco eventos en una mirada',
  ],
  'sm-101-c05': [
    'Product Backlog y Product Goal',
    'Sprint Backlog y Sprint Goal',
    'Increment y Definition of Done',
    'Cuidar la transparencia',
  ],
  'sm-101-c06': [
    'Autogestión',
    'Las posturas del Scrum Master',
    'Facilitar decisiones',
    'Conflictos e impedimentos',
    'Influir y cambiar hábitos',
  ],
  'sm-101-c07': [
    'El valor',
    'Los interesados',
    'Ordenar y refinar',
    'Dividir y dar tamaño',
  ],
  'sm-101-c08': [
    'Pronosticar con un rango',
    'Flujo y tiempo de ciclo',
    'Fechas fijas y entregas',
    'Medir sin dañar',
  ],
  'sm-101-c09': [
    'Varios equipos, un producto',
    'Calidad, deuda técnica y arquitectura',
    'PMO, contratos y jefes de proyecto',
    'Reglas, prácticas y mitos',
    'Scrum en 2026 y 2027',
  ],
  'sm-101-c10': [
    'El curso en una mirada',
    'El examen PSM I',
    'Cómo responder',
    'El vocabulario en inglés',
    'Pruebas de práctica',
  ],
}

export const outlines: readonly CourseOutline[] = [
  {
    courseId: 'pmp-201',
    title: 'Preparación para el examen PMP',
    exam: 'PMP',
    accent: 'pmp',
    summary: 'Para quienes ya dirigen proyectos y van a rendir el examen vigente desde julio de 2026.',
    basis: 'el temario del examen PMP vigente desde julio de 2026 y el PMBOK 8',
    learn: [
      'Resolver preguntas situacionales: qué hacer primero y por qué.',
      'Dirigir equipos, conflictos e interesados según el dominio Personas.',
      'Planificar y controlar alcance, tiempo, costo, calidad y riesgos.',
      'Elegir entre un enfoque predictivo, ágil o híbrido.',
      'Relacionar el proyecto con el valor, el cumplimiento y el cambio en la organización.',
    ],
    modules: [
      { title: 'Principios de la gestión de proyectos', lessons: 3, minutes: 129 },
      { title: 'Fundamentos de la dirección de proyectos', lessons: 9, minutes: 318 },
      { title: 'Herramientas y riesgos', lessons: 2, minutes: 71 },
      { title: 'Preparación práctica del examen', lessons: 1, minutes: 42 },
    ],
    topics: PMP_TOPICS,
    method: 'Cada clase explica sus temas con ejemplos, figuras y actividades, y sigue con un caso. Tres sesiones suman un taller. Al final están los cuestionarios y el simulador.',
    quizzes: 'cuestionarios al final del curso',
    hours: 24.2,
    lessonMinutes: [31, 51],
    plan: { sessions: 15, weeks: 5, perWeek: 3 },
    mockExam: { questions: 180, minutes: 240 },
    notices: [
      'Curso independiente: no está afiliado a PMI ni cuenta con su aprobación o patrocinio.',
      PMI_MARKS,
      'Textos, casos y preguntas originales. Las preguntas no provienen del examen real.',
      'Completar el curso no garantiza aprobar el examen ni que PMI acepte la postulación.',
      'La duración es una estimación de estudio: clases, casos, talleres y simulador. No son horas de formación acreditadas ante PMI y no cubren las 35 que pide para postular al PMP.',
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
    basis: 'el temario vigente del examen CAPM, publicado en 2023, con el PMBOK 8 como complemento',
    learn: [
      'Usar con seguridad el vocabulario de la dirección de proyectos.',
      'Armar un plan predictivo: alcance, cronograma, ruta crítica y costos.',
      'Reconocer cuándo conviene un marco ágil y cómo se trabaja en él.',
      'Levantar requisitos y seguirlos con técnicas de análisis del negocio.',
    ],
    modules: [
      { title: 'Principios de la gestión de proyectos', lessons: 3, minutes: 114 },
      { title: 'Fundamentos de la dirección de proyectos', lessons: 5, minutes: 162 },
      { title: 'Métodos ágiles y análisis del negocio', lessons: 3, minutes: 91 },
      { title: 'Preparación práctica del examen', lessons: 1, minutes: 34 },
    ],
    topics: CAPM_TOPICS,
    method: 'Cada clase explica sus temas con ejemplos, figuras y actividades. Varias sesiones suman un caso o un taller. Al final están los cuestionarios y el simulador.',
    quizzes: 'cuestionarios al final del curso',
    hours: 14.8,
    lessonMinutes: [29, 40],
    plan: { sessions: 12, weeks: 4, perWeek: 3 },
    mockExam: { questions: 150, minutes: 180 },
    notices: [
      'Curso independiente: no está afiliado a PMI ni cuenta con su aprobación.',
      PMI_MARKS,
      'Textos, caso y preguntas originales. Las preguntas no provienen del examen real.',
      'La duración es una estimación de estudio. No son horas de formación acreditadas ante PMI y no cubren las 23 que pide para postular al CAPM.',
    ],
    practice: [],
  },
  {
    courseId: 'sm-101',
    title: 'Scrum Master: fundamentos y práctica',
    exam: 'Scrum Master',
    accent: 'scrum',
    summary: 'Para quienes comienzan como Scrum Master o preparan la evaluación PSM I. No exige experiencia previa.',
    basis: 'la versión vigente de la Guía de Scrum, publicada en noviembre de 2020',
    learn: [
      'Explicar Scrum con precisión: responsabilidades, eventos y artefactos.',
      'Facilitar los eventos para que cumplan su propósito.',
      'Ayudar al equipo a organizarse y a quitar impedimentos.',
      'Trabajar con el Product Owner sobre el valor del producto.',
      'Responder situaciones reales y prepararte para un examen en inglés.',
    ],
    modules: [
      { title: 'Principios', lessons: 2, minutes: 62 },
      { title: 'Fundamentos', lessons: 3, minutes: 94 },
      { title: 'Herramientas', lessons: 4, minutes: 132 },
      { title: 'Preparación práctica', lessons: 1, minutes: 29 },
    ],
    topics: SM_TOPICS,
    method: 'Cada clase explica sus temas con ejemplos, figuras y actividades. Ocho sesiones suman un caso. Al final están los cuestionarios, uno de ellos en inglés, y el simulador.',
    quizzes: 'cuestionarios al final del curso',
    hours: 8.3,
    lessonMinutes: [28, 38],
    plan: { sessions: 10, weeks: 5, perWeek: 2, sessionLength: 'menos de 1 hora' },
    mockExam: { questions: 80, minutes: 60 },
    notices: [
      'Curso independiente. This training is not affiliated with Advanced Development Methods d/b/a Scrum.org (ADM) and does not constitute an endorsement of any product, service or point of view by ADM.',
      'Scrum.org™, Professional Scrum Master® and PSM I are trademarks and/or registered trademarks of Advanced Development Methods, Inc., d/b/a Scrum.org.',
      'Scrum se describe según la Guía de Scrum (noviembre de 2020), de Ken Schwaber y Jeff Sutherland, disponible en scrumguides.org bajo licencia CC BY-SA 4.0. Los textos, figuras, casos y preguntas del curso son explicaciones propias.',
    ],
    practice: [],
  },
]

export const outlineOf = (courseId: string) => outlines.find((o) => o.courseId === courseId)

export const lessonCount = (o: CourseOutline) => o.modules.reduce((n, m) => n + m.lessons, 0)

export const lessonSegments = (o: CourseOutline) => o.modules.map((m) => ({ name: m.title, value: m.lessons }))

/** "Unas 30 horas de estudio estimadas" */
export const studyText = ({ hours }: CourseOutline) => `Unas ${Math.round(hours)} horas de estudio estimadas`

/** "5 semanas, 3 sesiones por semana" */
export const rhythmText = ({ plan }: CourseOutline) => `${plan.weeks} semanas, ${plan.perWeek} sesiones por semana`

const hoursText = (minutes: number) => `${minutes / 60} ${minutes === 60 ? 'hora' : 'horas'}`

/** "15 sesiones de hasta 2 horas, más un simulador de 4 horas" */
export const sessionsText = ({ plan, mockExam }: CourseOutline) =>
  `${plan.sessions} sesiones de ${plan.sessionLength ?? 'hasta 2 horas'}${plan.sessionLength || mockExam.minutes > 120 ? `, más un simulador de ${hoursText(mockExam.minutes)}` : ''}`

/** "Clases de 4 a 8 minutos" */
export const paceText = (o: CourseOutline) => `Clases de ${o.lessonMinutes[0]} a ${o.lessonMinutes[1]} minutos`

/** "45 min", "2 h 43 min" */
export function minutesText(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return [hours > 0 && `${hours} h`, (rest > 0 || hours === 0) && `${rest} min`].filter(Boolean).join(' ')
}
