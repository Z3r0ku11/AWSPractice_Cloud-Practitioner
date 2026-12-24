import type { EcoTask } from './types'

// Task titles are own-wording Spanish paraphrases of the PMP ECO (July 2026), in ECO order; they are not ECO text.
// Source: question-bank/pmi/pmp-2026/eco-skeleton.json (enablers verified: 26 tasks, 138 enablers).
// Enabler ids follow `<taskId>-eNN` for NN = 1..enablerCount.
export const pmpEcoTasks: readonly EcoTask[] = [
  { id: 'people-t01', domainId: 'people', number: 1, title: 'Desarrollar una visión común', enablerCount: 4 },
  { id: 'people-t02', domainId: 'people', number: 2, title: 'Gestionar conflictos', enablerCount: 6 },
  { id: 'people-t03', domainId: 'people', number: 3, title: 'Liderar al equipo del proyecto', enablerCount: 7 },
  { id: 'people-t04', domainId: 'people', number: 4, title: 'Involucrar a los interesados', enablerCount: 6 },
  { id: 'people-t05', domainId: 'people', number: 5, title: 'Alinear las expectativas de los interesados', enablerCount: 4 },
  { id: 'people-t06', domainId: 'people', number: 6, title: 'Gestionar las expectativas de los interesados', enablerCount: 3 },
  { id: 'people-t07', domainId: 'people', number: 7, title: 'Asegurar la transferencia de conocimiento', enablerCount: 3 },
  { id: 'people-t08', domainId: 'people', number: 8, title: 'Planificar y gestionar la comunicación', enablerCount: 6 },
  { id: 'process-t01', domainId: 'process', number: 1, title: 'Desarrollar el plan integrado de dirección y planificar la entrega', enablerCount: 9 },
  { id: 'process-t02', domainId: 'process', number: 2, title: 'Desarrollar y gestionar el alcance del proyecto', enablerCount: 3 },
  { id: 'process-t03', domainId: 'process', number: 3, title: 'Asegurar una entrega basada en valor', enablerCount: 6 },
  { id: 'process-t04', domainId: 'process', number: 4, title: 'Planificar y gestionar los recursos', enablerCount: 2 },
  { id: 'process-t05', domainId: 'process', number: 5, title: 'Planificar y gestionar las adquisiciones', enablerCount: 10 },
  { id: 'process-t06', domainId: 'process', number: 6, title: 'Planificar y gestionar las finanzas', enablerCount: 7 },
  { id: 'process-t07', domainId: 'process', number: 7, title: 'Planificar y optimizar la calidad de productos y entregables', enablerCount: 7 },
  { id: 'process-t08', domainId: 'process', number: 8, title: 'Planificar y gestionar el cronograma', enablerCount: 8 },
  { id: 'process-t09', domainId: 'process', number: 9, title: 'Evaluar el estado del proyecto', enablerCount: 8 },
  { id: 'process-t10', domainId: 'process', number: 10, title: 'Gestionar el cierre del proyecto', enablerCount: 4 },
  { id: 'business-environment-t01', domainId: 'business-environment', number: 1, title: 'Definir y establecer la gobernanza del proyecto', enablerCount: 3 },
  { id: 'business-environment-t02', domainId: 'business-environment', number: 2, title: 'Planificar y gestionar el cumplimiento del proyecto', enablerCount: 7 },
  { id: 'business-environment-t03', domainId: 'business-environment', number: 3, title: 'Gestionar y controlar los cambios', enablerCount: 4 },
  { id: 'business-environment-t04', domainId: 'business-environment', number: 4, title: 'Remover impedimentos y gestionar incidencias', enablerCount: 6 },
  { id: 'business-environment-t05', domainId: 'business-environment', number: 5, title: 'Planificar y gestionar el riesgo', enablerCount: 7 },
  { id: 'business-environment-t06', domainId: 'business-environment', number: 6, title: 'Mejora continua', enablerCount: 3 },
  { id: 'business-environment-t07', domainId: 'business-environment', number: 7, title: 'Apoyar el cambio organizacional', enablerCount: 2 },
  { id: 'business-environment-t08', domainId: 'business-environment', number: 8, title: 'Evaluar los cambios del entorno externo del negocio', enablerCount: 3 },
]
