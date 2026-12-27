import { expect, test } from 'vitest'
import type { Access } from '../courses/access'
import { memberGroups, NAV_LINKS, pageTitle } from './navigation'

const member = (courses: string[], practice: string[]): Access => ({
  status: 'ready',
  courses: courses.map((courseId) => ({ courseId, title: courseId })),
  practice,
  practiceUntil: {},
  refresh: () => undefined,
})
const routes = (access: Access) => memberGroups(access).flatMap((g) => g.items.map((i) => i.to))

test('each address has its own tab title', () => {
  expect(pageTitle('/practica')).toBe('Práctica | Certification Practice Hub')
  expect(pageTitle('/cursos/pmp-201')).toBe('Cursos | Certification Practice Hub')
  expect(pageTitle('/certificado/PLA-1')).toBe('Certificado del curso | Certification Practice Hub')
  expect(pageTitle('/')).toMatch(/^Certification Practice Hub:/)
})

test('visitors, and accounts without a purchase, only get the public links', () => {
  expect(NAV_LINKS.map((i) => i.to)).toEqual(['/cursos', '/certificaciones', '/contacto'])
  for (const access of [{ status: 'closed' }, { status: 'signed-out' }, { status: 'loading' }, member([], [])] as Access[]) {
    expect(memberGroups(access)).toEqual([])
  }
})

test('the menu only lists what the person paid for', () => {
  const pmp = routes(member(['pmp-201'], ['pmp-2026']))
  expect(pmp).toEqual(expect.arrayContaining(['/campus/pmp-201', '/practica', '/simulacro', '/formulas-pmp', '/panel/pmp-2026', '/mi-espacio/calificaciones']))
  expect(pmp).not.toContain('/campus/capm-101')

  const capm = routes(member(['capm-101'], []))
  expect(capm).toEqual(['/campus/capm-101', '/mi-espacio/calificaciones', '/configuracion'])

  const tests = routes(member([], ['clf-c02']))
  expect(tests).toEqual(expect.arrayContaining(['/practica', '/panel/clf-c02', '/progreso']))
  expect(tests).not.toContain('/formulas-pmp')
  expect(tests).not.toContain('/mi-espacio/calificaciones')
})
