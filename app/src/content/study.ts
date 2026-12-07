// Study units written for this project in Spanish. They are original summaries, not copies of vendor text.
// References point to public documents (no page numbers are claimed). Units of third-party origin would
// carry origin: 'terceros'; Sprint 02 ships only own content.
export type StudyOrigin = 'propio' | 'terceros'

export interface StudyReference {
  title: string
  publisher: string
  /** Section title or number as published in a public table of contents; null when not identified. */
  section: string | null
  url: string
  /** Pages are not verified for any reference, so none is stated. */
  page: null
  /** 'pendiente-revision-humana': the section link to the concept is a proposal that still needs human review. */
  reviewStatus: 'enlace-publico' | 'pendiente-revision-humana'
}

export interface StudyUnit {
  id: string
  certId: string
  domainId: string
  /** ECO task (PMP) the unit supports; null for a whole domain. */
  taskId: string | null
  title: string
  summary: string
  keyPoints: string[]
  references: StudyReference[]
  /** ISO date of the last content review. */
  reviewedOn: string
  origin: StudyOrigin
}

const REVIEWED = '2026-12-05'

const aws = (title: string, section: string | null, url: string): StudyReference => ({
  title,
  publisher: 'Amazon Web Services',
  section,
  url,
  page: null,
  reviewStatus: 'enlace-publico',
})

const ECO_URL =
  'https://www.pmi.org/-/media/pmi/documents/public/pdf/microsites/announcements/pmp-examination-content-outline-2026.pdf'
const PMBOK_TOC_URL =
  'https://www.pmi.org/-/media/pmi/documents/public/pdf/publications/pmbok-guide-eighth-edition_table-of-contents.pdf'

const eco = (domain: string): StudyReference => ({
  title: 'PMP Examination Content Outline (julio 2026)',
  publisher: 'Project Management Institute',
  section: domain,
  url: ECO_URL,
  page: null,
  reviewStatus: 'enlace-publico',
})

const pmbok = (section: string): StudyReference => ({
  title: 'PMBOK Guide, octava edición (2025)',
  publisher: 'Project Management Institute',
  section,
  url: PMBOK_TOC_URL,
  page: null,
  reviewStatus: 'pendiente-revision-humana',
})

export const studyUnits: readonly StudyUnit[] = [
  // ---------- CLF-C02 ----------
  {
    id: 'clf-d1',
    certId: 'clf-c02',
    domainId: 'D1',
    taskId: null,
    title: 'Conceptos de la nube y pilares de arquitectura',
    summary:
      'La nube ofrece recursos de cómputo, almacenamiento y red bajo demanda, que se pagan según el uso. Entender sus ventajas y los pilares del marco de buenas prácticas permite justificar decisiones de diseño.',
    keyPoints: [
      'Ventajas: pago por uso, elasticidad, alcance global, agilidad y economías de escala.',
      'Un modelo de nube pública, privada o híbrida cambia quién opera la infraestructura.',
      'Los seis pilares del Well-Architected Framework: excelencia operativa, seguridad, fiabilidad, eficiencia del rendimiento, optimización de costos y sostenibilidad.',
      'Cambiar gasto de capital (CapEx) por gasto operativo (OpEx) reduce la inversión inicial.',
    ],
    references: [
      aws('AWS Well-Architected Framework', 'Introducción', 'https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html'),
      aws('Infraestructura global de AWS', null, 'https://aws.amazon.com/about-aws/global-infrastructure/'),
    ],
    reviewedOn: REVIEWED,
    origin: 'propio',
  },
  {
    id: 'clf-d2',
    certId: 'clf-c02',
    domainId: 'D2',
    taskId: null,
    title: 'Seguridad y responsabilidad compartida',
    summary:
      'AWS protege la infraestructura de la nube y el cliente protege lo que coloca en ella. IAM controla quién puede hacer qué sobre cada recurso.',
    keyPoints: [
      'Modelo de responsabilidad compartida: AWS es responsable de la seguridad “de” la nube; el cliente, de la seguridad “en” la nube.',
      'IAM: usuarios, grupos, roles y políticas; aplica el principio de mínimo privilegio.',
      'Activa la autenticación multifactor (MFA) y evita usar el usuario raíz en el trabajo diario.',
      'El cifrado en reposo y en tránsito protege los datos; los servicios de registro permiten auditar la actividad.',
    ],
    references: [
      aws('Modelo de responsabilidad compartida', null, 'https://aws.amazon.com/compliance/shared-responsibility-model/'),
      aws('Guía de usuario de IAM', 'Qué es IAM', 'https://docs.aws.amazon.com/IAM/latest/UserGuide/introduction.html'),
    ],
    reviewedOn: REVIEWED,
    origin: 'propio',
  },
  {
    id: 'clf-d3',
    certId: 'clf-c02',
    domainId: 'D3',
    taskId: null,
    title: 'Servicios principales de AWS',
    summary:
      'Conocer la categoría de cada servicio ayuda a elegir el adecuado: cómputo, almacenamiento, bases de datos y redes son la base de casi cualquier arquitectura.',
    keyPoints: [
      'Cómputo: EC2 para servidores virtuales, Lambda para código sin servidores, contenedores con ECS o EKS.',
      'Almacenamiento: S3 para objetos, EBS para bloques de una instancia, EFS para archivos compartidos.',
      'Bases de datos: RDS y Aurora relacionales, DynamoDB clave-valor.',
      'Redes: una VPC aísla la red lógica; Route 53 resuelve nombres; CloudFront distribuye contenido.',
    ],
    references: [
      aws('Guía de usuario de Amazon S3', 'Qué es Amazon S3', 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html'),
      aws('Guía de usuario de Amazon VPC', 'Qué es Amazon VPC', 'https://docs.aws.amazon.com/vpc/latest/userguide/what-is-amazon-vpc.html'),
    ],
    reviewedOn: REVIEWED,
    origin: 'propio',
  },
  {
    id: 'clf-d4',
    certId: 'clf-c02',
    domainId: 'D4',
    taskId: null,
    title: 'Facturación, precios y soporte',
    summary:
      'El costo en la nube depende del modelo de compra y de cuánto se use cada recurso. Las herramientas de costos permiten medir y controlar el gasto.',
    keyPoints: [
      'Modelos de compra de cómputo: bajo demanda, instancias reservadas, Savings Plans y Spot.',
      'La capa gratuita ofrece límites de uso sin costo según el tipo de oferta.',
      'Los presupuestos y la exploración de costos ayudan a detectar desvíos antes de que crezcan.',
      'Los planes de soporte difieren en tiempos de respuesta y acceso a asesoría técnica.',
    ],
    references: [
      aws('Precios de AWS', null, 'https://aws.amazon.com/pricing/'),
      aws('Capa gratuita de AWS', null, 'https://aws.amazon.com/free/'),
    ],
    reviewedOn: REVIEWED,
    origin: 'propio',
  },
  // ---------- AIF-C01 ----------
  {
    id: 'aif-d1',
    certId: 'aif-c01',
    domainId: 'D1',
    taskId: null,
    title: 'Fundamentos de IA y aprendizaje automático',
    summary:
      'El aprendizaje automático encuentra patrones en datos para predecir o clasificar. Distinguir los tipos de aprendizaje y el ciclo de vida de un modelo es la base del dominio.',
    keyPoints: [
      'Aprendizaje supervisado, no supervisado y por refuerzo se distinguen por el tipo de datos y de retroalimentación.',
      'El ciclo de vida incluye datos, entrenamiento, evaluación, despliegue y monitoreo.',
      'El sobreajuste ocurre cuando el modelo memoriza el entrenamiento y generaliza mal.',
      'Amazon SageMaker reúne herramientas para construir, entrenar y desplegar modelos.',
    ],
    references: [aws('Guía para desarrolladores de Amazon SageMaker', '¿Qué es Amazon SageMaker?', 'https://docs.aws.amazon.com/sagemaker/latest/dg/whatis.html')],
    reviewedOn: REVIEWED,
    origin: 'propio',
  },
  {
    id: 'aif-d2',
    certId: 'aif-c01',
    domainId: 'D2',
    taskId: null,
    title: 'Fundamentos de la IA generativa',
    summary:
      'Los modelos fundacionales se preentrenan con grandes volúmenes de datos y se adaptan a muchas tareas. Los tokens, el contexto y los parámetros de inferencia influyen en el resultado.',
    keyPoints: [
      'Un modelo fundacional sirve para varias tareas sin entrenar uno nuevo desde cero.',
      'Los embeddings representan texto como vectores y permiten buscar por significado.',
      'La temperatura controla cuán variable es la salida del modelo.',
      'Las alucinaciones son respuestas plausibles pero incorrectas; requieren mitigación.',
    ],
    references: [aws('Guía de usuario de Amazon Bedrock', '¿Qué es Amazon Bedrock?', 'https://docs.aws.amazon.com/bedrock/latest/userguide/what-is-bedrock.html')],
    reviewedOn: REVIEWED,
    origin: 'propio',
  },
  {
    id: 'aif-d3',
    certId: 'aif-c01',
    domainId: 'D3',
    taskId: null,
    title: 'Aplicaciones con modelos fundacionales',
    summary:
      'Elegir entre ingeniería de prompts, recuperación aumentada (RAG) y ajuste fino depende del costo, la precisión necesaria y los datos disponibles.',
    keyPoints: [
      'La ingeniería de prompts es la opción más barata y rápida para guiar al modelo.',
      'RAG añade información actualizada del propio negocio sin reentrenar.',
      'El ajuste fino adapta el modelo con datos etiquetados y tiene un costo mayor.',
      'Evalúa el modelo con métricas y revisión humana antes de ponerlo en producción.',
    ],
    references: [aws('Guía de usuario de Amazon Bedrock', null, 'https://docs.aws.amazon.com/bedrock/latest/userguide/what-is-bedrock.html')],
    reviewedOn: REVIEWED,
    origin: 'propio',
  },
  {
    id: 'aif-d4',
    certId: 'aif-c01',
    domainId: 'D4',
    taskId: null,
    title: 'Directrices para una IA responsable',
    summary:
      'Una IA responsable busca equidad, transparencia, privacidad y seguridad. Se evalúa a lo largo de todo el ciclo de vida del sistema.',
    keyPoints: [
      'El sesgo puede venir de los datos, del modelo o de cómo se usa el resultado.',
      'La explicabilidad ayuda a que las personas confíen en las decisiones y las auditen.',
      'La supervisión humana es importante cuando el impacto de un error es alto.',
      'Documenta el propósito, los datos y las limitaciones del modelo.',
    ],
    references: [aws('IA responsable en AWS', null, 'https://aws.amazon.com/ai/responsible-ai/')],
    reviewedOn: REVIEWED,
    origin: 'propio',
  },
  {
    id: 'aif-d5',
    certId: 'aif-c01',
    domainId: 'D5',
    taskId: null,
    title: 'Seguridad, cumplimiento y gobernanza de la IA',
    summary:
      'Los datos y modelos de IA se protegen con los mismos principios que otras cargas: mínimo privilegio, cifrado, registro y cumplimiento de la normativa aplicable.',
    keyPoints: [
      'Controla el acceso a modelos y datos con roles y políticas de IAM.',
      'Cifra los datos de entrenamiento y de inferencia en reposo y en tránsito.',
      'Registra el uso para auditoría y trazabilidad.',
      'Revisa los requisitos de privacidad antes de usar datos personales en un modelo.',
    ],
    references: [aws('Modelo de responsabilidad compartida', null, 'https://aws.amazon.com/compliance/shared-responsibility-model/')],
    reviewedOn: REVIEWED,
    origin: 'propio',
  },
  // ---------- SAA-C03 ----------
  {
    id: 'saa-d1',
    certId: 'saa-c03',
    domainId: 'D1',
    taskId: null,
    title: 'Diseño de arquitecturas seguras',
    summary:
      'La seguridad se diseña por capas: identidad, red, datos y detección. Cada capa limita el alcance de un error o de un ataque.',
    keyPoints: [
      'Aplica mínimo privilegio con políticas de IAM y roles en lugar de claves permanentes.',
      'Segmenta la red con subredes, grupos de seguridad y listas de control de acceso.',
      'Cifra los datos en reposo y en tránsito, y administra las claves con un servicio dedicado.',
      'Registra y monitorea la actividad para detectar y responder a incidentes.',
    ],
    references: [aws('Pilar de seguridad del Well-Architected Framework', null, 'https://docs.aws.amazon.com/wellarchitected/latest/security-pillar/welcome.html')],
    reviewedOn: REVIEWED,
    origin: 'propio',
  },
  {
    id: 'saa-d2',
    certId: 'saa-c03',
    domainId: 'D2',
    taskId: null,
    title: 'Diseño de arquitecturas resilientes',
    summary:
      'Una arquitectura resiliente tolera fallos de componentes y se recupera de ellos. Se logra con redundancia, desacoplamiento y planes de recuperación probados.',
    keyPoints: [
      'Distribuye la carga en varias zonas de disponibilidad.',
      'Desacopla componentes con colas y notificaciones para absorber picos y fallos.',
      'Define el RTO y el RPO y elige la estrategia de recuperación ante desastres que los cumpla.',
      'Automatiza las copias de seguridad y prueba la restauración.',
    ],
    references: [aws('Pilar de fiabilidad del Well-Architected Framework', null, 'https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html')],
    reviewedOn: REVIEWED,
    origin: 'propio',
  },
  {
    id: 'saa-d3',
    certId: 'saa-c03',
    domainId: 'D3',
    taskId: null,
    title: 'Diseño de arquitecturas de alto rendimiento',
    summary:
      'El rendimiento depende de elegir el recurso adecuado para cada carga y de medir para ajustarlo. La elasticidad evita pagar por capacidad ociosa.',
    keyPoints: [
      'Elige el tipo de almacenamiento y de base de datos según el patrón de acceso.',
      'Usa el escalado automático para seguir la demanda.',
      'Acerca el contenido al usuario con una red de distribución y cachés.',
      'Mide con métricas antes de cambiar el tamaño o el tipo de un recurso.',
    ],
    references: [aws('Pilar de eficiencia del rendimiento del Well-Architected Framework', null, 'https://docs.aws.amazon.com/wellarchitected/latest/performance-efficiency-pillar/welcome.html')],
    reviewedOn: REVIEWED,
    origin: 'propio',
  },
  {
    id: 'saa-d4',
    certId: 'saa-c03',
    domainId: 'D4',
    taskId: null,
    title: 'Diseño de arquitecturas optimizadas en costos',
    summary:
      'Optimizar costos es ajustar la capacidad a la necesidad real y elegir el modelo de compra más conveniente, sin sacrificar los requisitos de la carga.',
    keyPoints: [
      'Dimensiona los recursos según el uso medido.',
      'Combina compra bajo demanda con compromisos de uso para cargas estables.',
      'Usa clases de almacenamiento y ciclos de vida acordes con la frecuencia de acceso.',
      'Etiqueta los recursos para atribuir costos y detectar gasto innecesario.',
    ],
    references: [aws('Pilar de optimización de costos del Well-Architected Framework', null, 'https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/welcome.html')],
    reviewedOn: REVIEWED,
    origin: 'propio',
  },
  // ---------- PMP 2026 ----------
  {
    id: 'pmp-people',
    certId: 'pmp-2026',
    domainId: 'people',
    taskId: null,
    title: 'People: liderar y comprometer a las personas',
    summary:
      'El dominio People trata de liderar al equipo, resolver conflictos, comprometer a los interesados y comunicar con claridad. El director de proyecto facilita antes que imponer.',
    keyPoints: [
      'Una visión compartida alinea decisiones y esfuerzos del equipo.',
      'Los conflictos se analizan por su causa antes de elegir una estrategia de resolución.',
      'Un equipo con autonomía y objetivos claros rinde mejor que uno controlado en detalle.',
      'La comunicación se planifica según las necesidades de cada interesado.',
    ],
    references: [eco('Dominio People'), pmbok('Guía, 2.5 Stakeholders Performance Domain'), pmbok('Estándar, 3.8 Build an Empowered Culture')],
    reviewedOn: REVIEWED,
    origin: 'propio',
  },
  {
    id: 'pmp-process',
    certId: 'pmp-2026',
    domainId: 'process',
    taskId: null,
    title: 'Process: planificar, ejecutar y controlar el trabajo',
    summary:
      'El dominio Process cubre cómo se planifica y se entrega el proyecto: alcance, cronograma, costos, calidad, recursos, adquisiciones y cierre. El enfoque (predictivo, ágil o híbrido) determina cómo se aplican.',
    keyPoints: [
      'Elige el enfoque de desarrollo según la incertidumbre, la cadencia de entrega y el contexto.',
      'La línea base de alcance, cronograma y costo permite medir el desempeño.',
      'Las entregas basadas en valor priorizan lo que más beneficia al negocio.',
      'El cierre incluye aceptar entregables, transferir conocimiento y registrar lecciones aprendidas.',
    ],
    references: [eco('Dominio Process'), pmbok('Estándar, 4.2 Project Development Approaches'), pmbok('Guía, 2.3 Schedule Performance Domain')],
    reviewedOn: REVIEWED,
    origin: 'propio',
  },
  {
    id: 'pmp-business',
    certId: 'pmp-2026',
    domainId: 'business-environment',
    taskId: null,
    title: 'Business Environment: gobernanza, cumplimiento y cambio',
    summary:
      'El dominio Business Environment une el proyecto con la organización: gobernanza, cumplimiento, gestión de cambios, riesgos y evolución del entorno externo.',
    keyPoints: [
      'La gobernanza define la estructura, los derechos de decisión y los informes del proyecto.',
      'Los cambios se evalúan y se aprueban mediante un proceso definido.',
      'El riesgo se identifica, se analiza y se atiende de forma proactiva.',
      'Los cambios del entorno externo pueden exigir ajustar el alcance o el enfoque.',
    ],
    references: [eco('Dominio Business Environment'), pmbok('Guía, 2.1 Governance Performance Domain'), pmbok('Estándar, 1.3.2 Connecting Organizational Governance and Project Governance')],
    reviewedOn: REVIEWED,
    origin: 'propio',
  },
  {
    id: 'pmp-people-t02',
    certId: 'pmp-2026',
    domainId: 'people',
    taskId: 'people-t02',
    title: 'Gestionar conflictos',
    summary:
      'Un conflicto es una oportunidad de aclarar expectativas si se atiende pronto. Primero se identifica su origen y su contexto; después se aplica una estrategia acordada.',
    keyPoints: [
      'Distingue el conflicto de tareas del de relaciones personales.',
      'Escucha a las partes y busca intereses comunes antes de proponer soluciones.',
      'Establece reglas básicas para que el equipo sepa cómo se tratan las discrepancias.',
      'Escala a la autoridad adecuada solo cuando el equipo no puede resolverlo.',
    ],
    references: [eco('Dominio People, tarea 2'), pmbok('Guía, 2.5 Stakeholders Performance Domain')],
    reviewedOn: REVIEWED,
    origin: 'propio',
  },
  {
    id: 'pmp-process-t06',
    certId: 'pmp-2026',
    domainId: 'process',
    taskId: 'process-t06',
    title: 'Planificar y gestionar las finanzas (valor ganado)',
    summary:
      'La gestión del valor ganado compara lo planificado, lo logrado y lo gastado. Con tres valores base (PV, EV y AC) se obtienen variaciones, índices y pronósticos.',
    keyPoints: [
      'CV = EV − AC y SV = EV − PV; un valor negativo indica sobrecosto o retraso.',
      'CPI = EV ÷ AC y SPI = EV ÷ PV; menor que 1 indica bajo desempeño.',
      'EAC estima el costo final; ETC = EAC − AC es lo que falta gastar.',
      'Practica los cálculos en la página Fórmulas PMP.',
    ],
    references: [eco('Dominio Process, tarea 6'), pmbok('Guía, 2.4 Finance Performance Domain')],
    reviewedOn: REVIEWED,
    origin: 'propio',
  },
  {
    id: 'pmp-process-t08',
    certId: 'pmp-2026',
    domainId: 'process',
    taskId: 'process-t08',
    title: 'Planificar y gestionar el cronograma',
    summary:
      'El cronograma ordena las actividades según sus dependencias. La ruta crítica es el camino más largo y marca la duración mínima del proyecto.',
    keyPoints: [
      'Una actividad de la ruta crítica no tiene holgura: si se retrasa, se retrasa el proyecto.',
      'La holgura total es la diferencia entre el inicio tardío y el inicio temprano.',
      'La estimación de tres puntos reduce el sesgo de una sola cifra.',
      'En enfoques ágiles el plan se ajusta por iteración según la velocidad observada.',
    ],
    references: [eco('Dominio Process, tarea 8'), pmbok('Guía, 2.3 Schedule Performance Domain')],
    reviewedOn: REVIEWED,
    origin: 'propio',
  },
  {
    id: 'pmp-business-t05',
    certId: 'pmp-2026',
    domainId: 'business-environment',
    taskId: 'business-environment-t05',
    title: 'Planificar y gestionar el riesgo',
    summary:
      'El riesgo es un evento incierto que puede afectar a los objetivos, para bien (oportunidad) o para mal (amenaza). Se gestiona con un ciclo continuo de identificar, analizar, responder y vigilar.',
    keyPoints: [
      'El valor monetario esperado (EMV) es probabilidad × impacto.',
      'Respuestas a amenazas: evitar, mitigar, transferir o aceptar.',
      'Respuestas a oportunidades: explotar, mejorar, compartir o aceptar.',
      'La reserva de contingencia cubre riesgos identificados; la de gestión, los no identificados.',
    ],
    references: [eco('Dominio Business Environment, tarea 5'), pmbok('Guía, 2.7 Risk Performance Domain')],
    reviewedOn: REVIEWED,
    origin: 'propio',
  },
]

export function unitsFor(certId: string): StudyUnit[] {
  return studyUnits.filter((u) => u.certId === certId)
}
