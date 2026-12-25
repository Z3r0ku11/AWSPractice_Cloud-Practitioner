import { expect, test } from 'vitest'
import { pageTitle } from './navigation'

test('each address has its own tab title', () => {
  expect(pageTitle('/practica')).toBe('Práctica | Certification Practice Hub')
  expect(pageTitle('/cursos/pmp-201')).toBe('Cursos | Certification Practice Hub')
  expect(pageTitle('/certificado/PLA-1')).toBe('Certificado del curso | Certification Practice Hub')
  expect(pageTitle('/')).toMatch(/^Certification Practice Hub:/)
})
