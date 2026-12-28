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
  /** Level of the course, by the experience that it expects. */
  level: 'Inicial' | 'Intermedio' | 'Avanzado'
  accent: 'aws' | 'pmp' | 'scrum' | 'ia'
  summary: string
  /** Exam or guide in force that the content follows, checked on its official page. */
  basis: string
  /** What to know or have before starting, if anything. */
  needs?: string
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
  plan: { sessions: number; weeks: number; perWeek: number | string; sessionLength?: string }
  mockExam: { questions: number; minutes: number }
  /** The course prepares for no outside exam: `mockExam` is its own final test, and the site does not call it an exam simulator. */
  ownFinal?: boolean
  /** Files that the student can download: `recursos.json` of the course. */
  downloads: number
  notices: readonly string[]
  /** Certification of this site whose question bank comes with the course, if any. */
  certificationId?: string
  /** Practice tests of this site for the course. Empty: the site has no bank for that exam yet. */
  practice: readonly PracticeLink[]
  /** Certification whose practice tests exist in this site but are sold apart: the course does not include them. */
  practiceSold?: string
}

/** Practice tests, bought alone or with a course, stay open this many days from the payment. The course itself never expires. */
export const PRACTICE_DAYS = 365

/** Last time that the courses were checked against the exams in force. */
export const REVIEWED = 'diciembre de 2026'

export const INDEPENDENCE = 'Cursos independientes, sin afiliación con PMI, Scrum.org ni Amazon Web Services.'
export const PMI_MARKS = 'PMP, CAPM, PMBOK y PMI son marcas registradas de Project Management Institute, Inc.'
export const AWS_MARKS = 'AWS y los nombres de sus servicios y certificaciones son marcas de Amazon.com, Inc. o sus filiales.'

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

const CLF_TOPICS: CourseOutline['topics'] = {
  'clf-101-c01': [
    'La idea central',
    'Las seis ventajas de la nube',
    'Las palabras de una buena arquitectura',
    'Modelos de servicio y de implementación',
  ],
  'clf-101-c02': [
    'Un marco para hacer buenas preguntas',
    'Los pilares, uno por uno',
    'Principios de diseño para la nube',
  ],
  'clf-101-c03': [
    'Comparar costos de verdad',
    'Preparar a la organización: AWS CAF',
    'Siete estrategias para migrar',
  ],
  'clf-101-c04': [
    'Regiones, zonas y ubicaciones de borde',
    'Resistir fallas y acercarse a los usuarios',
    'Cómo se le dan instrucciones a AWS',
    'Extender AWS hacia lo local',
  ],
  'clf-101-c05': [
    'Amazon EC2: servidores virtuales',
    'Crecer, repartir y recuperarse',
    'Contenedores',
    'Cómputo sin servidores',
    'Otras opciones de cómputo',
  ],
  'clf-101-c06': [
    'Una red propia dentro de AWS',
    'Dos guardias distintos',
    'Conectar oficinas y redes',
    'Del teléfono del lector a la tienda',
  ],
  'clf-101-c07': [
    'Tres formas de guardar',
    'Amazon S3 y sus clases',
    'Mover los datos sin pensarlo',
    'Conectar lo local, respaldar y recuperar',
  ],
  'clf-101-c08': [
    'Elegir una base de datos',
    'Trasladar bases de datos',
    'Del dato a la decisión',
    'Inteligencia artificial lista para usar',
  ],
  'clf-101-c09': [
    'Aplicaciones que se avisan',
    'Construir y publicar aplicaciones',
    'Negocio, puestos de trabajo y dispositivos',
    'Observar y gobernar',
  ],
  'clf-101-c10': [
    'Quién protege qué',
    'IAM: quién puede hacer qué',
    'Credenciales y formas de ingreso',
    'El usuario raíz',
  ],
  'clf-101-c11': [
    'Proteger la entrada',
    'Encontrar problemas',
    'Cifrar',
    'Cumplir y demostrar',
    'Dónde informarse y a quién avisar',
  ],
  'clf-101-c12': [
    'Cómo cobra AWS',
    'Opciones de compra de cómputo',
    'Herramientas para cada momento',
    'Reducir el gasto sin dañar el servicio',
  ],
  'clf-101-c13': [
    'Los planes de AWS Support',
    'Tres paneles que avisan',
    'Aprender y resolver por cuenta propia',
    'Personas y empresas que ayudan',
  ],
  'clf-101-c14': [
    'El curso en una mirada',
    'Las condiciones del examen',
    'Cómo responder',
    'Los que más se confunden',
    'Pruebas de práctica',
  ],
}

const AIF_TOPICS: CourseOutline['topics'] = {
  'aif-101-c01': [
    'Una familia de conceptos',
    'Las palabras del oficio',
    'Aprender bien, ni de más ni de menos',
    'Sesgo y equidad',
    'El examen que preparas',
  ],
  'aif-101-c02': [
    'Los datos que alimentan un modelo',
    'Tres maneras de aprender',
    'Entrenar, validar y probar',
    'Cuatro formas de entregar una respuesta',
    'Un pronóstico de principio a fin',
  ],
  'aif-101-c03': [
    'Dónde aporta y dónde estorba',
    'La técnica según la pregunta',
    'Servicios listos para usar',
    'Construir uno propio o partir de uno enorme',
    'Lo que cambió en 2026',
  ],
  'aif-101-c04': [
    'Las etapas de una canalización',
    'De dónde sale el modelo y cómo se usa',
    'MLOps: que funcione también el martes',
    'Cuatro números que cuentan la historia',
    'Lo que le importa al negocio',
  ],
  'aif-101-c05': [
    'Del texto a los números',
    'Los modelos que generan',
    'La vida de un modelo fundacional',
    'Cuánto cuesta conversar',
    'Ingeniería de contexto',
  ],
  'aif-101-c06': [
    'Lo que hace bien y lo que hace mal',
    'Elegir el modelo',
    '¿Vale la pena?',
    'Las piezas de AWS',
    'Pagar por lo que se necesita',
  ],
  'aif-101-c07': [
    'Qué es un agente',
    'Las piezas de un agente',
    'Cuando trabajan varios',
    'MCP: un enchufe común',
    'Construir y operar agentes en AWS',
  ],
  'aif-101-c08': [
    'Elegir el modelo para una aplicación',
    'Los ajustes de la respuesta',
    'RAG: responder con fuentes',
    'RAG en AWS',
    'RAG aplicado',
  ],
  'aif-101-c09': [
    'Las partes de una instrucción',
    'Técnicas para pedir',
    'Mejorar con método',
    'Cuando alguien pide con malas intenciones',
    'Hasta dónde llega una instrucción',
  ],
  'aif-101-c10': [
    'La escalera de la personalización',
    'Cómo se entrena y se ajusta',
    'Preparar los datos',
    'Medir un modelo',
    'Medir la aplicación completa',
  ],
  'aif-101-c11': [
    'Qué es la IA responsable',
    'Sesgo: de dónde viene y cómo se encuentra',
    'Riesgos legales y de confianza',
    'Guardrails: límites que se pueden configurar',
    'Transparencia y explicabilidad',
  ],
  'aif-101-c12': [
    'Responsabilidades y accesos',
    'Proteger los datos',
    'Amenazas propias de la IA',
    'Cumplir y poder demostrarlo',
    'Gobernar datos y proyectos',
  ],
  'aif-101-c13': [
    'El curso en una mirada',
    'Lo que más se confunde',
    'Cómo analizar una pregunta',
    'Las pruebas de práctica',
    'Los trámites y el día del examen',
  ],
}

const SAA_TOPICS: CourseOutline['topics'] = {
  'saa-101-c01': [
    'Qué hace un arquitecto de soluciones',
    'Regiones, zonas y borde',
    'Quién protege qué',
    'El Marco de Buena Arquitectura',
    'El examen SAA-C03',
  ],
  'saa-101-c02': [
    'Las piezas de IAM',
    'Leer una política',
    'Roles en lugar de claves',
    'Acceso entre cuentas',
    'Mínimo privilegio, en la práctica',
  ],
  'saa-101-c03': [
    'Una cuenta no alcanza',
    'Reglas que nadie puede saltarse',
    'Cuentas nuevas ya ordenadas',
    'Una sola identidad para las personas',
    'Registros y auditoría de toda la organización',
  ],
  'saa-101-c04': [
    'Una red propia',
    'El diseño de tres capas',
    'Dos guardias distintos',
    'Hablar con AWS sin salir a internet',
    'Ver y vigilar la red',
  ],
  'saa-101-c05': [
    'Cifrar en reposo',
    'Cifrar en tránsito y guardar secretos',
    'Frenar los ataques',
    'Detectar a tiempo',
    'Conservar y recuperar',
  ],
  'saa-101-c06': [
    'Elegir el servidor',
    'Servidores reemplazables',
    'Repartir el trabajo',
    'Decidir cuántos',
    'La tienda completa',
  ],
  'saa-101-c07': [
    'Tres formas de guardar',
    'Amazon S3',
    'Proteger y acelerar S3',
    'Discos para servidores: EBS',
    'Carpetas compartidas: EFS y FSx',
  ],
  'saa-101-c08': [
    'Relacional o no relacional',
    'Amazon RDS: copias con dos propósitos',
    'Amazon Aurora',
    'Amazon DynamoDB',
    'Caché, conexiones y bases especiales',
  ],
  'saa-101-c09': [
    'Por qué separar',
    'Amazon SQS: la cola',
    'Avisar a muchos: SNS y EventBridge',
    'Procesos de varios pasos',
    'Diseñar para lo que sale mal',
  ],
  'saa-101-c10': [
    'AWS Lambda',
    'La puerta de entrada: Amazon API Gateway',
    'Contenedores',
    'Pasar una aplicación a contenedores',
    'Trabajos por lotes y otras opciones',
  ],
  'saa-101-c11': [
    'Resistir sin que se note',
    'Cuánto se puede perder',
    'Dirigir a los usuarios: Amazon Route 53',
    'Respaldos que funcionan',
    'Ver antes de que reclamen',
  ],
  'saa-101-c12': [
    'Acercar la tienda al cliente',
    'Unir la empresa con AWS',
    'Unir muchas redes',
    'Nombres que funcionan en ambos lados',
    'Diseñar para crecer',
  ],
  'saa-101-c13': [
    'Decidir antes de mover',
    'Mover archivos',
    'Datos que no paran de llegar',
    'El lago de datos',
    'Sumar inteligencia sin entrenar modelos',
  ],
  'saa-101-c14': [
    'Primero, ver',
    'Comprar cómputo',
    'Usar solo lo necesario',
    'Datos más baratos',
    'La red, el costo que nadie mira',
  ],
  'saa-101-c15': [
    'La arquitectura completa',
    'Palabras que deciden',
    'Pares que se confunden',
    'Las pruebas de práctica',
    'El día del examen',
  ],
}

const AWS_NOTICES: CourseOutline['notices'] = [
  'Curso independiente: no está afiliado a Amazon Web Services ni cuenta con su respaldo.',
  AWS_MARKS,
  'Textos, casos y preguntas originales. Las preguntas no provienen del examen real.',
  'Completar el curso no otorga la certificación ni garantiza aprobar el examen.',
  'La duración es una estimación de estudio.',
]

const IA1_TOPICS: CourseOutline['topics'] = {
  'ia-101-c01': [
    'Una familia, no una sola cosa',
    'Aprender y después trabajar',
    'Cómo llegamos hasta aquí',
    'Un becario brillante y sin memoria',
    'Tu primer encargo',
  ],
  'ia-101-c02': [
    'Tokens: las piezas del texto',
    'Contexto: lo que cabe sobre la mesa',
    'De completar frases a conversar',
    'Por qué inventa y cuándo razona',
  ],
  'ia-101-c03': [
    'Modelo, producto y plan',
    'Quién es quién',
    'Elegir con una prueba y no con una opinión',
    '¿Pagar o no pagar?',
    'Antes de escribir: cinco ajustes',
  ],
  'ia-101-c04': [
    'Las seis piezas',
    'Contexto en su punto',
    'Ordenar la entrada y la salida',
    'Corregir es parte del encargo',
  ],
  'ia-101-c05': [
    'Con ejemplos o sin ellos',
    'Pensar por pasos',
    'Explorar caminos',
    'Criticar, mejorar y ordenar',
    'Instrucciones que escriben instrucciones',
  ],
  'ia-101-c06': [
    'Cazar respuestas inventadas',
    'Sesgos: lo que el modelo da por normal',
    'Datos personales y secretos',
    '¿De quién es lo que creó la IA?',
    'Cuánto revisar',
  ],
  'ia-101-c07': [
    'Tres maneras de buscar',
    'Encargar una investigación',
    'Preguntar a tus documentos',
    'Estudiar de verdad',
  ],
  'ia-101-c08': [
    'Elegir las tareas',
    'Correo y reuniones',
    'Planificar y decidir',
    'Tu biblioteca de instrucciones',
    '¿Ganaste tiempo?',
  ],
}
const IA2_TOPICS: CourseOutline['topics'] = {
  'ia-201-c01': [
    'Cómo nace una imagen',
    'Describir como quien dirige una foto',
    'Editar en vez de rezar',
    'Elegir herramienta y leer la licencia',
    'Una herramienta que ya no está',
  ],
  'ia-201-c02': [
    'Pensar en tomas',
    'Dirigir el movimiento',
    'Voz, música y subtítulos',
    '¿Generar o grabar?',
  ],
  'ia-201-c03': [
    'El brief: una página que ahorra veinte',
    'Una voz reconocible',
    'Una idea, varios canales',
    'Probar, revisar y publicar',
  ],
  'ia-201-c04': [
    'Primero, una planilla sana',
    'Fórmulas en español corriente',
    'IA dentro de las celdas',
    'De la pregunta a la respuesta',
  ],
  'ia-201-c05': [
    'Tres capas que no se mezclan',
    'La plantilla',
    'Asistentes dentro del documento',
    'El control antes de enviar',
  ],
  'ia-201-c06': [
    'Qué cambió en diciembre de 2026',
    'Anatomía de una habilidad',
    'Crearla y probarla',
    'Compartir con cuidado',
  ],
  'ia-201-c07': [
    'El proceso antes que la herramienta',
    'Zapier y Make',
    'APIs y webhooks, sin miedo',
    'Que no se te escape de las manos',
  ],
  'ia-201-c08': [
    'Qué es un agente',
    'Diseñar el encargo',
    'Autonomía por etapas',
    'Cuando el texto trae una trampa',
    '¿Está haciendo un buen trabajo?',
  ],
}
const IA3_TOPICS: CourseOutline['topics'] = {
  'ia-301-c01': [
    'Tres maneras de trabajar',
    'Crear y modificar',
    'Depurar, probar y documentar',
    'Git: volver atrás sin drama',
    'Lo que revisas antes de confiar',
  ],
  'ia-301-c02': [
    'Antes de escribir código',
    'La primera llamada',
    'Respuestas que un programa entiende',
    'Cuando algo falla',
  ],
  'ia-301-c03': [
    'La idea',
    'Fragmentos y vectores',
    'Buscar bien',
    'Responder con las fuentes',
    'Dónde se rompe',
  ],
  'ia-301-c04': [
    'Qué resuelve una biblioteca',
    'Herramientas',
    'Memoria',
    'El caso completo',
  ],
  'ia-301-c05': [
    'Dibujar un asistente',
    'El final de Flowise',
    'Preguntas de prueba',
    'Quién pone la nota',
    'Publicar sin sustos',
  ],
  'ia-301-c06': [
    'Memoria en una secuencia',
    'Práctica: inventar nombres',
    'Dos redes en competencia',
    'Qué las reemplazó',
  ],
  'ia-301-c07': [
    'Cuándo conviene',
    'Los ejemplos mandan',
    'LoRA y QLoRA',
    'Antes y después',
  ],
  'ia-301-c08': [
    'De completar a ayudar',
    'El modelo que aprende a puntuar',
    'DPO: ir directo a los pares',
    'Recompensas con reglas',
  ],
  'ia-301-c09': [
    'Qué ofrecer',
    'Diagnosticar y proponer',
    'Precio y piloto',
    'Acuerdos y boletas',
    'Tu proyecto final',
  ],
}
export const IA_MARKS = 'ChatGPT, Claude, Gemini y los demás nombres de productos son marcas de sus dueños, que no patrocinan ni respaldan los cursos.'
export const IA_OWN = 'Los cursos de IA no preparan para una certificación oficial.'
const IA_NOTICES = [
  `Curso independiente. ${IA_MARKS}`,
  `${IA_OWN} El certificado es del curso.`,
  'Las herramientas de IA cambian varias veces al año y algunas tienen planes de pago, que no están incluidos.',
  'Textos, casos, figuras y preguntas originales.',
  'La duración es una estimación de estudio.',
]

export const outlines: readonly CourseOutline[] = [
  {
    courseId: 'pmp-201',
    title: 'Preparación para el examen PMP',
    exam: 'PMP',
    level: 'Avanzado',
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
    downloads: 81,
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
    level: 'Inicial',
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
    downloads: 29,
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
    level: 'Inicial',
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
    downloads: 15,
    notices: [
      'Curso independiente. This training is not affiliated with Advanced Development Methods d/b/a Scrum.org (ADM) and does not constitute an endorsement of any product, service or point of view by ADM.',
      'Scrum.org™, Professional Scrum Master® and PSM I are trademarks and/or registered trademarks of Advanced Development Methods, Inc., d/b/a Scrum.org.',
      'Scrum se describe según la Guía de Scrum (noviembre de 2020), de Ken Schwaber y Jeff Sutherland, disponible en scrumguides.org bajo licencia CC BY-SA 4.0. Los textos, figuras, casos y preguntas del curso son explicaciones propias.',
    ],
    practice: [],
  },
  {
    courseId: 'clf-101',
    title: 'Preparación para el examen AWS Certified Cloud Practitioner',
    exam: 'Cloud Practitioner',
    level: 'Inicial',
    accent: 'aws',
    summary: 'Para quienes comienzan en AWS desde cualquier área, técnica o de negocio. No exige experiencia previa.',
    basis: 'la guía oficial del examen CLF-C02, versión 1.3, de octubre de 2026',
    learn: [
      'Explicar qué es la nube y qué ventajas aporta a una organización.',
      'Reconocer los servicios principales de AWS y para qué sirve cada uno.',
      'Distinguir qué protege AWS y qué debe proteger el cliente.',
      'Comparar precios, opciones de compra y planes de soporte.',
      'Analizar las preguntas del examen y descartar alternativas.',
    ],
    modules: [
      { title: 'Conceptos de la nube', lessons: 3, minutes: 66 },
      { title: 'Tecnología y servicios', lessons: 6, minutes: 137 },
      { title: 'Seguridad y cumplimiento', lessons: 2, minutes: 50 },
      { title: 'Costos y soporte', lessons: 2, minutes: 52 },
      { title: 'Preparación práctica', lessons: 1, minutes: 29 },
    ],
    topics: CLF_TOPICS,
    method: 'Cada clase explica sus temas con ejemplos, figuras y actividades. Nueve sesiones suman un caso. Al final están los cuestionarios y el simulador.',
    quizzes: 'cuestionarios al final del curso',
    hours: 9.5,
    lessonMinutes: [18, 30],
    plan: { sessions: 14, weeks: 7, perWeek: 2, sessionLength: 'menos de 1 hora' },
    mockExam: { questions: 65, minutes: 90 },
    downloads: 17,
    notices: AWS_NOTICES,
    practice: [],
    practiceSold: 'clf-c02',
  },
  {
    courseId: 'aif-101',
    title: 'Preparación para el examen AWS Certified AI Practitioner',
    exam: 'AI Practitioner',
    level: 'Inicial',
    accent: 'aws',
    summary: 'Para quienes usan o evalúan soluciones de inteligencia artificial en AWS, sin necesidad de programar.',
    basis: 'la guía oficial del examen AIF-C01, versión 1.2, de octubre de 2026',
    learn: [
      'Explicar la IA, el aprendizaje automático y la IA generativa con sus términos.',
      'Reconocer cuándo conviene usar IA y qué servicio de AWS corresponde.',
      'Escribir mejores instrucciones y decidir entre RAG, ajuste fino y agentes.',
      'Medir un modelo y la aplicación que lo usa.',
      'Aplicar criterios de IA responsable, seguridad y gobernanza.',
    ],
    modules: [
      { title: 'Fundamentos de IA y aprendizaje automático', lessons: 4, minutes: 98 },
      { title: 'IA generativa', lessons: 3, minutes: 78 },
      { title: 'Aplicaciones de modelos fundacionales', lessons: 3, minutes: 84 },
      { title: 'IA responsable, seguridad y preparación', lessons: 3, minutes: 84 },
    ],
    topics: AIF_TOPICS,
    method: 'Cada clase explica sus temas con ejemplos, figuras y actividades. Cuatro sesiones suman un caso. Al final están los cuestionarios y el simulador.',
    quizzes: 'cuestionarios al final del curso',
    hours: 8.4,
    lessonMinutes: [22, 30],
    plan: { sessions: 13, weeks: 4, perWeek: '3 o 4', sessionLength: 'menos de 1 hora' },
    mockExam: { questions: 65, minutes: 90 },
    downloads: 15,
    notices: AWS_NOTICES,
    practice: [],
    practiceSold: 'aif-c01',
  },
  {
    courseId: 'saa-101',
    title: 'Preparación para el examen AWS Certified Solutions Architect - Associate',
    exam: 'Solutions Architect',
    level: 'Intermedio',
    accent: 'aws',
    summary: 'Para quienes ya conocen los servicios básicos de AWS y quieren diseñar soluciones completas.',
    basis: 'la guía oficial del examen SAA-C03, versión 1.1, de octubre de 2026',
    learn: [
      'Diseñar accesos, redes y protección de datos seguros.',
      'Elegir cómputo, almacenamiento y bases de datos según cada necesidad.',
      'Lograr que una aplicación crezca, resista fallas y se recupere.',
      'Conectar redes, migrar datos y analizarlos.',
      'Reducir costos sin perder rendimiento ni disponibilidad.',
    ],
    modules: [
      { title: 'Fundamentos y arquitecturas seguras', lessons: 5, minutes: 167 },
      { title: 'Construir la solución', lessons: 5, minutes: 159 },
      { title: 'Arquitecturas completas', lessons: 4, minutes: 140 },
      { title: 'Preparación práctica del examen', lessons: 1, minutes: 29 },
    ],
    topics: SAA_TOPICS,
    method: 'Cada clase explica sus temas con ejemplos, figuras y actividades. Varias sesiones suman un caso o un taller. Al final están los cuestionarios y el simulador.',
    quizzes: 'cuestionarios al final del curso',
    hours: 15.7,
    lessonMinutes: [28, 41],
    plan: { sessions: 15, weeks: 5, perWeek: 3 },
    mockExam: { questions: 65, minutes: 130 },
    downloads: 17,
    notices: AWS_NOTICES,
    practice: [],
    practiceSold: 'saa-c03',
  },
  {
    courseId: 'ia-n1',
    title: 'IA en la práctica 1: Usar',
    exam: 'IA 1: Usar',
    level: 'Inicial',
    accent: 'ia',
    ownFinal: true,
    summary: 'Para quienes quieren trabajar mejor con asistentes como ChatGPT, Claude o Gemini. No exige experiencia previa.',
    basis: 'un temario propio, con las herramientas comprobadas en sus páginas oficiales',
    needs: 'Un computador o teléfono con internet y una cuenta gratuita en un asistente. Todas las actividades se pueden hacer sin pagar un plan.',
    learn: [
      'Explicar con palabras simples cómo funciona un asistente y por qué se equivoca.',
      'Elegir una herramienta y un plan según tu tarea.',
      'Escribir instrucciones claras y corregir hasta obtener lo que necesitas.',
      'Comprobar respuestas y cuidar datos personales y derechos.',
      'Investigar, estudiar y organizar tu día con IA.',
    ],
    modules: [
      { title: 'Conocer la herramienta', lessons: 4, minutes: 91 },
      { title: 'Trabajar con criterio', lessons: 4, minutes: 97 },
    ],
    topics: IA1_TOPICS,
    method: 'Cada clase explica sus temas con ejemplos, figuras y actividades. Dos sesiones suman un caso. Al final están los cuestionarios y la evaluación final.',
    quizzes: 'cuestionarios al final del curso',
    hours: 4.2,
    lessonMinutes: [21, 25],
    plan: { sessions: 8, weeks: 4, perWeek: 2, sessionLength: 'menos de 1 hora' },
    mockExam: { questions: 20, minutes: 30 },
    downloads: 10,
    notices: IA_NOTICES,
    practice: [],
  },
  {
    courseId: 'ia-n2',
    title: 'IA en la práctica 2: Crear y automatizar',
    exam: 'IA 2: Crear',
    level: 'Intermedio',
    accent: 'ia',
    ownFinal: true,
    summary: 'Para quienes ya usan un asistente y quieren producir contenido y automatizar tareas. No exige programar.',
    basis: 'un temario propio, con las herramientas comprobadas en sus páginas oficiales',
    needs: 'Haber hecho el nivel 1 o usar un asistente con soltura. Las actividades principales se hacen con planes gratuitos, y las que piden un plan de pago traen una alternativa.',
    learn: [
      'Crear imágenes, video y voz con intención, y con los permisos en regla.',
      'Preparar una campaña completa a partir de un brief.',
      'Analizar planillas y armar informes sin copiar cifras a mano.',
      'Crear un asistente a medida y probarlo antes de compartirlo.',
      'Automatizar un proceso y poner límites a un agente.',
    ],
    modules: [
      { title: 'Crear', lessons: 4, minutes: 112 },
      { title: 'Automatizar', lessons: 4, minutes: 111 },
    ],
    topics: IA2_TOPICS,
    method: 'Cada clase explica sus temas con ejemplos, figuras y actividades. Dos sesiones suman un caso. Al final están los cuestionarios y la evaluación final.',
    quizzes: 'cuestionarios al final del curso',
    hours: 4.8,
    lessonMinutes: [24, 31],
    plan: { sessions: 8, weeks: 4, perWeek: 2, sessionLength: 'menos de 1 hora' },
    mockExam: { questions: 20, minutes: 30 },
    downloads: 10,
    notices: IA_NOTICES,
    practice: [],
  },
  {
    courseId: 'ia-n3',
    title: 'IA en la práctica 3: Construir',
    exam: 'IA 3: Construir',
    level: 'Avanzado',
    accent: 'ia',
    ownFinal: true,
    summary: 'Para quienes quieren crear sus propios asistentes con código y entender cómo se ajusta un modelo.',
    basis: 'un temario propio, con las herramientas comprobadas en sus páginas oficiales',
    needs: 'Haber hecho los niveles 1 y 2, o una experiencia equivalente, y saber qué es una variable y una función. Un computador con Python o un cuaderno en la nube. Algunas prácticas usan una API de pago por uso, que no está incluida.',
    learn: [
      'Programar con ayuda de un copiloto y revisar lo que escribe.',
      'Conectar un programa a un modelo de lenguaje.',
      'Crear un chatbot que responde con tus documentos.',
      'Medir la calidad de un asistente antes de publicarlo.',
      'Entender las RNN, las GAN y el ajuste de modelos con prácticas pequeñas.',
    ],
    modules: [
      { title: 'Construir asistentes', lessons: 5, minutes: 159 },
      { title: 'Modelos propios y oficio', lessons: 4, minutes: 119 },
    ],
    topics: IA3_TOPICS,
    method: 'Cada clase explica sus temas con ejemplos, figuras y actividades. Dos sesiones suman un caso. Al final están los cuestionarios y la evaluación final.',
    quizzes: 'cuestionarios al final del curso',
    hours: 5.8,
    lessonMinutes: [26, 35],
    plan: { sessions: 9, weeks: 4, perWeek: '2 o 3', sessionLength: 'menos de 1 hora' },
    mockExam: { questions: 20, minutes: 30 },
    downloads: 12,
    notices: IA_NOTICES,
    practice: [],
  },
]

/** Areas of the catalog. `cover`: course whose picture stands for the area. */
export const AREAS = [
  { id: 'proyectos', name: 'Gestión de proyectos', cover: 'pmp-201' },
  { id: 'nube', name: 'Nube de AWS', cover: 'saa-101' },
  { id: 'ia', name: 'Inteligencia artificial', cover: 'ia-n1' },
] as const

export const areaOf = ({ accent }: CourseOutline): (typeof AREAS)[number]['id'] =>
  accent === 'aws' ? 'nube' : accent === 'ia' ? 'ia' : 'proyectos'

export const outlineOf = (courseId: string) => outlines.find((o) => o.courseId === courseId)

export const lessonCount = (o: CourseOutline) => o.modules.reduce((n, m) => n + m.lessons, 0)

export const lessonSegments = (o: CourseOutline) => o.modules.map((m) => ({ name: m.title, value: m.lessons }))

/** "Unas 30 horas de estudio estimadas" */
export const studyText = ({ hours }: CourseOutline) => `Unas ${Math.round(hours)} horas de estudio estimadas`

/** "5 semanas, 3 sesiones por semana" */
export const rhythmText = ({ plan }: CourseOutline) => `${plan.weeks} semanas, ${plan.perWeek} sesiones por semana`

/** "4 horas", "90 minutos" */
const hoursText = (minutes: number) =>
  minutes % 60 ? `${minutes} minutos` : `${minutes / 60} ${minutes === 60 ? 'hora' : 'horas'}`

/** "Simulador", or "Evaluación final" when the course prepares for no outside exam. */
export const finalName = ({ ownFinal }: CourseOutline) => (ownFinal ? 'Evaluación final' : 'Simulador')

/** "15 sesiones de hasta 2 horas, más un simulador de 4 horas" */
export const sessionsText = ({ plan, mockExam, ownFinal }: CourseOutline) =>
  `${plan.sessions} sesiones de ${plan.sessionLength ?? 'hasta 2 horas'}${plan.sessionLength || mockExam.minutes > 120 ? `, más ${ownFinal ? 'una evaluación final' : 'un simulador'} de ${hoursText(mockExam.minutes)}` : ''}`

/** "Clases de 4 a 8 minutos" */
export const paceText = (o: CourseOutline) => `Clases de ${o.lessonMinutes[0]} a ${o.lessonMinutes[1]} minutos`

/** "45 min", "2 h 43 min" */
export function minutesText(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return [hours > 0 && `${hours} h`, (rest > 0 || hours === 0) && `${rest} min`].filter(Boolean).join(' ')
}
