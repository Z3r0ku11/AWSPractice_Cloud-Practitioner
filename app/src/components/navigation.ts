import { getCertification } from '../certifications'
import type { Access } from '../courses/access'
import { outlineOf } from '../courses/outlines'

export interface NavItem {
  to: string
  label: string
}
export interface NavGroup {
  id: string
  label: string
  items: readonly NavItem[]
}

/** What every visitor sees. Practice and mock exams are not here: they open with a purchase. */
export const NAV_LINKS: readonly NavItem[] = [
  { to: '/cursos', label: 'Cursos' },
  { to: '/certificaciones', label: 'Certificaciones' },
  { to: '/contacto', label: 'Contacto' },
]

/** Private area of the person who signed in. */
export const SPACE = '/mi-espacio'

export interface SpacePage extends NavItem {
  /** Last part of its address; empty for the summary. */
  section: string
}

export const SPACE_PAGES: readonly SpacePage[] = [
  ['', 'Resumen'],
  ['cursos', 'Mis cursos'],
  ['pruebas', 'Pruebas de práctica'],
  ['calificaciones', 'Mis calificaciones'],
  ['certificados', 'Mis certificados'],
  ['compras', 'Mis inscripciones'],
  ['cuenta', 'Mi cuenta'],
].map(([section, label]) => ({ section, label, to: section ? `${SPACE}/${section}` : SPACE }))

const PRACTICE: readonly NavItem[] = [
  { to: '/practica', label: 'Práctica' },
  { to: '/simulacro', label: 'Simulacro' },
  { to: '/centro-estudio', label: 'Centro de estudio' },
  { to: '/flashcards', label: 'Flashcards' },
]
const FORMULAS: NavItem = { to: '/formulas-pmp', label: 'Fórmulas PMP' }
const GRADES: NavItem = { to: `${SPACE}/calificaciones`, label: 'Mis calificaciones' }
const RESULTS: readonly NavItem[] = [
  { to: '/progreso', label: 'Mi progreso' },
  { to: '/historial', label: 'Historial' },
]
const SETTINGS: NavItem = { to: '/configuracion', label: 'Configuración' }

/** Sections of an enrolled person: only those of the courses and tests they paid for. */
export function memberGroups(access: Access): NavGroup[] {
  if (access.status !== 'ready' || (access.courses.length === 0 && access.practice.length === 0)) return []
  const practises = access.practice.length > 0
  return [
    {
      id: 'estudiar',
      label: 'Estudiar',
      items: [
        ...access.courses.map((c) => {
          const outline = outlineOf(c.courseId)
          return { to: `/campus/${c.courseId}`, label: outline ? `Curso ${outline.exam}` : c.title }
        }),
        ...(practises ? PRACTICE : []),
        ...(access.practice.includes('pmp-2026') ? [FORMULAS] : []),
      ],
    },
    {
      id: 'avance',
      label: 'Mi avance',
      items: [
        ...access.practice.map((id) => ({ to: `/panel/${id}`, label: `Panel ${getCertification(id)?.code ?? id}` })),
        ...(practises ? RESULTS : []),
        ...(access.courses.length > 0 ? [GRADES] : []),
        SETTINGS,
      ],
    },
  ]
}

export const CONDITIONS: NavItem = { to: '/condiciones', label: 'Condiciones de inscripción' }

const SITE = 'Certification Practice Hub'
const OTHER_PAGES: readonly NavItem[] = [
  { to: '/quiz', label: 'Práctica' },
  { to: '/paquetes', label: 'Paquetes de cursos' },
  CONDITIONS,
  { to: '/panel', label: 'Mi panel' },
  { to: '/campus', label: 'Mi curso' },
  { to: SPACE, label: 'Mi espacio' },
  { to: '/ingresar', label: 'Iniciar sesión' },
  { to: '/compra', label: 'Resultado de la inscripción' },
  { to: '/certificado', label: 'Certificado del curso' },
]

/** Browser tab title of an address, so tabs, history and bookmarks can be told apart. */
export function pageTitle(pathname: string): string {
  const all = [...NAV_LINKS, ...PRACTICE, FORMULAS, ...RESULTS, ...SPACE_PAGES.filter((p) => p.section), SETTINGS, ...OTHER_PAGES]
  const page = all.find((i) => pathname === i.to || pathname.startsWith(`${i.to}/`))
  return page ? `${page.label} | ${SITE}` : `${SITE}: cursos y simuladores para certificarte`
}
