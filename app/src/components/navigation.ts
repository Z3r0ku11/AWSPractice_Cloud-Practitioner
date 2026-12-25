export interface NavItem {
  to: string
  label: string
}

/** Main destinations: one click away. */
export const NAV_LINKS: readonly NavItem[] = [
  { to: '/certificaciones', label: 'Certificaciones' },
  { to: '/cursos', label: 'Cursos' },
  { to: '/practica', label: 'Práctica' },
  { to: '/simulacro', label: 'Simulacro' },
]

/** Everything else, grouped by what the person wants to do. */
export const NAV_GROUPS: readonly { label: string; items: readonly NavItem[] }[] = [
  {
    label: 'Estudiar',
    items: [
      { to: '/centro-estudio', label: 'Centro de estudio' },
      { to: '/flashcards', label: 'Flashcards' },
      { to: '/formulas-pmp', label: 'Fórmulas PMP' },
      { to: '/guia-examen', label: 'Guía del examen' },
    ],
  },
  {
    label: 'Mi avance',
    items: [
      { to: '/progreso', label: 'Mi progreso' },
      { to: '/historial', label: 'Historial' },
      { to: '/configuracion', label: 'Configuración' },
    ],
  },
]

const SITE = 'Certification Practice Hub'
const OTHER_PAGES: readonly NavItem[] = [
  { to: '/quiz', label: 'Práctica' },
  { to: '/campus', label: 'Mis cursos' },
  { to: '/ingresar', label: 'Iniciar sesión' },
  { to: '/compra', label: 'Resultado de la compra' },
  { to: '/certificado', label: 'Certificado del curso' },
]

/** Browser tab title of an address, so tabs, history and bookmarks can be told apart. */
export function pageTitle(pathname: string): string {
  const all = [...NAV_LINKS, ...NAV_GROUPS.flatMap((g) => g.items), ...OTHER_PAGES]
  const page = all.find((i) => pathname === i.to || pathname.startsWith(`${i.to}/`))
  return page ? `${page.label} | ${SITE}` : `${SITE}: pruebas de práctica y cursos de certificación`
}
