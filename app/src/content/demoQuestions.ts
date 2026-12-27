import { outlineOf } from '../courses/outlines'

/**
 * The free demo: three questions for each course and each certification. They are the only questions the published
 * site carries; everything else comes from the API, after the purchase. The ones with a bank are copied from it, and
 * demoQuestions.test.ts fails if a copy stops matching. The ones of CAPM and Scrum Master were written for this demo:
 * they are not taken from the paid courses.
 */
export interface DemoQuestion {
  questionId: string
  question: string
  options: readonly { id: string; text: string }[]
  correct: string
  why: string
}

export const DEMO_SIZE = 3

/** Keys: course ids and certification ids. A course with a question bank shows the demo of that bank. */
const demos: Record<string, readonly DemoQuestion[]> = {
  'pmp-2026': [
    {
      questionId: 'pmp-2026-ai-original-es-pe-01',
      question:
        'Dos ingenieros senior de un proyecto predictivo discuten sobre el enfoque técnico y el desacuerdo ya retrasa las tareas del cronograma. ¿Qué debe hacer primero el director del proyecto?',
      options: [
        { id: 'A', text: 'Ignorar el desacuerdo hasta que se resuelva solo' },
        { id: 'B', text: 'Decidir por su cuenta el enfoque y comunicarlo sin discusión' },
        { id: 'C', text: 'Escalar el caso al patrocinador sin hablar antes con ellos' },
        { id: 'D', text: 'Reunir a ambos para entender cada postura y buscar una solución que atienda los intereses de los dos' },
      ],
      correct: 'D',
      why: 'La resolución colaborativa de problemas busca comprender los intereses de cada parte y llegar a una solución aceptada por ambas, y suele ser el primer paso apropiado.',
    },
    {
      questionId: 'pmp-2026-ai-original-es-pr01-046',
      question:
        'El enunciado del alcance de un portal de clientes dice que el sistema debe ser rápido y fácil de usar, y el cliente quedó conforme con esa redacción. El director del proyecto teme que surjan disputas al momento de la aceptación. ¿Qué debe hacer antes de aprobar la línea base?',
      options: [
        { id: 'A', text: 'Eliminar el requisito para evitar discusiones posteriores sobre su cumplimiento' },
        { id: 'B', text: 'Acordar con el cliente criterios medibles, como un tiempo de respuesta máximo, y registrarlos en el alcance' },
        { id: 'C', text: 'Definir los criterios internamente según el criterio del equipo técnico y comunicarlos al terminar el proyecto' },
        { id: 'D', text: 'Mantener la redacción actual, porque el cliente quedó conforme y se conserva flexibilidad para la aceptación' },
      ],
      correct: 'B',
      why: 'Un acuerdo de alcance útil incluye criterios de aceptación medibles y consensuados con los interesados antes de fijar la línea base. Convierten requisitos subjetivos en condiciones verificables y evitan disputas al validar los entregables.',
    },
    {
      questionId: 'pmp-2026-ai-original-es-be-06',
      question:
        'Una nueva regulación aplicable al sector afecta a un entregable ya planificado. ¿Qué debe hacer el director del proyecto?',
      options: [
        { id: 'A', text: 'Eliminar el entregable sin consultar a nadie' },
        { id: 'B', text: 'Pedir al equipo que decida individualmente cómo cumplirla' },
        { id: 'C', text: 'Evaluar el impacto en el plan, actualizar los requisitos de cumplimiento y gestionar los cambios necesarios' },
        { id: 'D', text: 'Ignorar la regulación hasta la auditoría' },
      ],
      correct: 'C',
      why: 'El cumplimiento se gestiona evaluando el impacto y actualizando el plan mediante el control de cambios.',
    },
  ],
  'clf-c02': [
    {
      questionId: 'clf-c02-ai-original-es-d1-06',
      question:
        'Una empresa necesita migrar rápidamente una aplicación a AWS sin cambiar su código ni su arquitectura. ¿Qué estrategia de migración debe usar?',
      options: [
        { id: 'A', text: 'Rehospedar (lift and shift)' },
        { id: 'B', text: 'Rediseñar (refactor) la aplicación como microservicios' },
        { id: 'C', text: 'Recomprar un producto SaaS equivalente' },
        { id: 'D', text: 'Retirar la aplicación' },
      ],
      correct: 'A',
      why: 'Rehospedar mueve la aplicación tal cual a AWS con cambios mínimos, por lo que es la estrategia más rápida.',
    },
    {
      questionId: 'clf-c02-ai-original-es-d2-01',
      question:
        'Según el modelo de responsabilidad compartida de AWS, ¿cuál es una responsabilidad del cliente cuando usa instancias de Amazon EC2?',
      options: [
        { id: 'A', text: 'Proteger físicamente los centros de datos' },
        { id: 'B', text: 'Mantener el hardware donde se ejecutan las instancias' },
        { id: 'C', text: 'Mantener la infraestructura de red global de AWS' },
        { id: 'D', text: 'Aplicar parches al sistema operativo invitado de sus instancias' },
      ],
      correct: 'D',
      why: 'AWS es responsable de la seguridad «de» la nube; el cliente es responsable de la seguridad «en» la nube, incluido el sistema operativo invitado en EC2.',
    },
    {
      questionId: 'clf-c02-ai-original-es-d4-04',
      question:
        'Una empresa quiere recibir una alerta cuando su gasto mensual en AWS supere un umbral definido. ¿Qué servicio debe configurar?',
      options: [
        { id: 'A', text: 'AWS CloudTrail' },
        { id: 'B', text: 'AWS Budgets' },
        { id: 'C', text: 'Amazon Route 53' },
        { id: 'D', text: 'AWS WAF' },
      ],
      correct: 'B',
      why: 'AWS Budgets permite definir presupuestos de costo y uso y recibir alertas al superarlos.',
    },
  ],
  'aif-c01': [
    {
      questionId: 'aif-c01-ai-original-es-d1-03',
      question:
        'Se quiere predecir el precio de venta de una vivienda, un valor numérico continuo, a partir de sus características. ¿Qué tipo de problema es?',
      options: [
        { id: 'A', text: 'Regresión' },
        { id: 'B', text: 'Detección de anomalías con etiquetas de categoría' },
        { id: 'C', text: 'Clasificación binaria' },
        { id: 'D', text: 'Agrupamiento' },
      ],
      correct: 'A',
      why: 'La regresión predice valores numéricos continuos, como un precio.',
    },
    {
      questionId: 'aif-c01-ai-original-es-d3-02',
      question:
        'Una empresa quiere que un asistente responda usando sus documentos internos más recientes, sin volver a entrenar el modelo cada vez que cambian. ¿Qué enfoque es el más adecuado?',
      options: [
        { id: 'A', text: 'Preentrenar un modelo nuevo cada semana' },
        { id: 'B', text: 'Ajustar los parámetros de red de la VPC' },
        { id: 'C', text: 'Generación aumentada por recuperación (RAG)' },
        { id: 'D', text: 'Eliminar los documentos y confiar solo en el modelo' },
      ],
      correct: 'C',
      why: 'RAG recupera fragmentos relevantes de una fuente de datos y los añade al prompt, de modo que las respuestas se basan en información actualizada.',
    },
    {
      questionId: 'aif-c01-ai-original-es-d4-04',
      question:
        'Una aplicación generativa debe bloquear respuestas con contenido dañino y evitar ciertos temas definidos por la empresa. ¿Qué capacidad de Amazon Bedrock ayuda?',
      options: [
        { id: 'A', text: 'Amazon S3 Glacier' },
        { id: 'B', text: 'AWS Snowball' },
        { id: 'C', text: 'Guardrails de Amazon Bedrock' },
        { id: 'D', text: 'Amazon EC2 Spot' },
      ],
      correct: 'C',
      why: 'Los guardrails permiten configurar filtros de contenido y temas denegados para entradas y salidas del modelo.',
    },
  ],
  'saa-c03': [
    {
      questionId: 'saa-c03-ai-original-es-d1-08',
      question:
        'Una aplicación móvil debe permitir que los usuarios suban fotos directamente a S3 usando credenciales temporales con permisos limitados, sin incrustar claves en la aplicación. ¿Qué servicio ayuda a lograrlo?',
      options: [
        { id: 'A', text: 'AWS Snowball' },
        { id: 'B', text: 'Amazon Cognito (grupos de identidades)' },
        { id: 'C', text: 'Amazon Route 53' },
        { id: 'D', text: 'AWS Artifact' },
      ],
      correct: 'B',
      why: 'Los grupos de identidades de Cognito entregan credenciales temporales de AWS a usuarios autenticados o invitados con un rol de IAM limitado.',
    },
    {
      questionId: 'saa-c03-ai-original-es-d2-06',
      question:
        'Por requisitos de recuperación ante desastres, los objetos nuevos de un bucket de S3 deben copiarse automáticamente a un bucket en otra región. ¿Qué característica debe habilitarse?',
      options: [
        { id: 'A', text: 'Clase de almacenamiento S3 Glacier Deep Archive' },
        { id: 'B', text: 'S3 Transfer Acceleration' },
        { id: 'C', text: 'Replicación entre regiones (CRR) de S3' },
        { id: 'D', text: 'Un punto de enlace de VPC para S3' },
      ],
      correct: 'C',
      why: 'La replicación entre regiones copia de forma asíncrona los objetos nuevos a un bucket de destino en otra región.',
    },
    {
      questionId: 'saa-c03-ai-original-es-d4-01',
      question:
        'Una empresa almacena objetos en S3 cuyos patrones de acceso son impredecibles y quiere optimizar costos automáticamente sin afectar al rendimiento. ¿Qué clase debe usar?',
      options: [
        { id: 'A', text: 'S3 One Zone-IA para todos los objetos críticos' },
        { id: 'B', text: 'Mantener todo en S3 Standard' },
        { id: 'C', text: 'S3 Intelligent-Tiering' },
        { id: 'D', text: 'S3 Glacier Deep Archive' },
      ],
      correct: 'C',
      why: 'Intelligent-Tiering mueve objetos entre niveles de acceso según el uso, sin cargos de recuperación.',
    },
  ],
  'capm-101': [
    {
      questionId: 'demo-capm-1',
      question:
        'Una empresa construye una nueva sucursal en ocho meses. Cuando abra, el personal de la sucursal atenderá público todos los días, sin fecha de término. ¿Cómo se clasifica cada trabajo?',
      options: [
        { id: 'A', text: 'Ambos son proyectos, porque los financia la misma empresa' },
        { id: 'B', text: 'La construcción es un proyecto y la atención diaria es una operación' },
        { id: 'C', text: 'La construcción es una operación y la atención diaria es un proyecto' },
        { id: 'D', text: 'La construcción es un programa y la atención diaria es un portafolio' },
      ],
      correct: 'B',
      why: 'Un proyecto es temporal y crea un resultado único, como la sucursal. La atención diaria es continua y repetitiva: es una operación.',
    },
    {
      questionId: 'demo-capm-2',
      question:
        'Un cronograma tiene dos caminos entre el inicio y el fin. El camino A suma 14 días y el camino B suma 18 días. Una actividad que está solo en el camino A se atrasa 2 días. ¿Qué ocurre con la fecha de término?',
      options: [
        { id: 'A', text: 'Se atrasa 2 días' },
        { id: 'B', text: 'Se atrasa 4 días' },
        { id: 'C', text: 'No cambia, porque el camino A todavía tiene holgura' },
        { id: 'D', text: 'Se adelanta, porque el camino B pasa a tener holgura' },
      ],
      correct: 'C',
      why: 'La ruta crítica es el camino más largo: B, con 18 días. El camino A tiene 4 días de holgura, así que un atraso de 2 días lo deja en 16 y no mueve la fecha de término.',
    },
    {
      questionId: 'demo-capm-3',
      question:
        'Al levantar requisitos para una aplicación de reservas, cada área describe el proceso actual de una manera distinta. ¿Qué técnica ayuda mejor a que todos acuerden cómo funciona el proceso?',
      options: [
        { id: 'A', text: 'Un taller con las áreas para dibujar juntas el flujo del proceso' },
        { id: 'B', text: 'Una encuesta anónima con preguntas de sí o no' },
        { id: 'C', text: 'Una estimación del costo de la aplicación' },
        { id: 'D', text: 'Un informe de estado enviado por correo' },
      ],
      correct: 'A',
      why: 'En un taller las áreas ven el mismo flujo, comparan sus versiones y resuelven las diferencias en el momento. La encuesta recoge opiniones por separado, y los otros dos no sirven para levantar requisitos.',
    },
  ],
  'sm-101': [
    {
      questionId: 'demo-sm-1',
      question:
        'Durante la Daily Scrum, los Developers se dirigen al Scrum Master para rendirle cuentas de lo que hizo cada uno. ¿Qué conviene que haga el Scrum Master?',
      options: [
        { id: 'A', text: 'Anotar cada informe y enviarlo a la gerencia' },
        { id: 'B', text: 'Suspender la Daily Scrum hasta la próxima Sprint Retrospective' },
        { id: 'C', text: 'Ayudarlos a usar el evento para revisar su avance hacia el Sprint Goal y ajustar su plan' },
        { id: 'D', text: 'Pedir al Product Owner que asigne las tareas del día' },
      ],
      correct: 'C',
      why: 'La Daily Scrum es de los Developers: sirve para inspeccionar el avance hacia el Sprint Goal y adaptar el Sprint Backlog. El Scrum Master los ayuda a entender ese propósito, no recibe informes.',
    },
    {
      questionId: 'demo-sm-2',
      question:
        'A mitad del Sprint, una parte importante de la empresa pide agregar una función nueva. ¿Quién decide el orden en que esa función entra al Product Backlog?',
      options: [
        { id: 'A', text: 'El Product Owner' },
        { id: 'B', text: 'El Scrum Master' },
        { id: 'C', text: 'Los Developers, por votación' },
        { id: 'D', text: 'La persona que la pidió' },
      ],
      correct: 'A',
      why: 'El Product Owner es responsable de ordenar el Product Backlog. Los demás pueden pedir cambios, pero lo hacen conversando con esa persona.',
    },
    {
      questionId: 'demo-sm-3',
      question:
        'Al final del Sprint, un elemento del Product Backlog funciona, pero le faltan pruebas que la Definition of Done exige. ¿Qué corresponde hacer?',
      options: [
        { id: 'A', text: 'Presentarlo en la Sprint Review como terminado y completar las pruebas después' },
        { id: 'B', text: 'Alargar el Sprint hasta terminar las pruebas' },
        { id: 'C', text: 'Quitar esas pruebas de la Definition of Done para poder entregarlo' },
        { id: 'D', text: 'No incluirlo en el Increment y devolverlo al Product Backlog para considerarlo más adelante' },
      ],
      correct: 'D',
      why: 'Un trabajo que no cumple la Definition of Done no se puede entregar ni presentar en la Sprint Review: vuelve al Product Backlog. La duración del Sprint no se extiende.',
    },
  ],
}

const bankOf = (courseId: string) => {
  const course = outlineOf(courseId)
  return course?.certificationId ?? course?.practiceSold
}

export const demoFor = (offerId: string): readonly DemoQuestion[] =>
  demos[bankOf(offerId) ?? offerId] ?? []
