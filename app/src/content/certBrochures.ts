/** Public text of the practice tests of each certification. Numbers come from the certification config and the catalog counts. */
export const certBrochures: Record<string, { summary: string; forWhom: string }> = {
  'clf-c02': {
    summary: 'Practica los conceptos de la nube de AWS, sus servicios, su seguridad y su facturación.',
    forWhom: 'Para quienes comienzan en AWS desde cualquier área, técnica o de negocio.',
  },
  'aif-c01': {
    summary: 'Practica los fundamentos de la inteligencia artificial, la IA generativa y su uso responsable en AWS.',
    forWhom: 'Para quienes usan o evalúan soluciones de IA en AWS sin ser especialistas.',
  },
  'saa-c03': {
    summary: 'Practica el diseño de arquitecturas seguras, resilientes, rápidas y eficientes en costos.',
    forWhom: 'Para quienes ya trabajan con servicios de AWS y quieren diseñar soluciones completas.',
  },
  'pmp-2026': {
    summary: 'Practica situaciones de proyectos predictivos, ágiles e híbridos con el temario vigente desde julio de 2026.',
    forWhom: 'Para quienes ya estudiaron para el PMP y solo quieren ejercitar.',
  },
}
