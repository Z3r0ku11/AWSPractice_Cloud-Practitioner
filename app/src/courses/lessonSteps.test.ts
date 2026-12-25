import { describe, expect, it } from 'vitest'
import { lessonSteps } from './lessonSteps'

const text = (n: number, word = 'palabra') => Array.from({ length: n }, () => word).join(' ')

describe('lessonSteps', () => {
  it('drops the repeated title and keeps a short lesson in one step', () => {
    expect(lessonSteps('# 1.1 Título\n\nUna idea.\n\n## Otra\n\nBreve.')).toEqual(['Una idea.\n\n## Otra\n\nBreve.'])
    expect(lessonSteps('')).toEqual([''])
  })

  it('opens a step at each heading or label once there is enough text', () => {
    const steps = lessonSteps(`${text(60)}\n\n## Dos\n${text(60)}\n\n**Ideas clave**\n- una`)
    expect(steps).toHaveLength(3)
    expect(steps[1]).toMatch(/^## Dos/)
    expect(steps[2]).toMatch(/^\*\*Ideas clave/)
  })

  it('breaks long texts between paragraphs, and never after a heading or an announcement', () => {
    const steps = lessonSteps(`${text(100)}\n\nEstas son las partes:\n\n- ${text(90)}\n\n- otra`)
    expect(steps).toEqual([text(100), `Estas son las partes:\n\n- ${text(90)}\n\n- otra`])
  })

  it('hides the answer of an activity in the next step', () => {
    expect(lessonSteps('## Actividad\n\nEscribe dos riesgos.\n\n**Pauta.** Dos ejemplos.')).toEqual([
      '## Actividad\n\nEscribe dos riesgos.',
      '**Pauta.** Dos ejemplos.',
    ])
  })

  it('follows only the breaks of the author when there are any, except inside code', () => {
    expect(lessonSteps(`Uno.\n\n---\n\n## Dos\n\n${text(300)}`)).toEqual(['Uno.', `## Dos\n\n${text(300)}`])
    const code = '```\na\n\n---\n\n# b\n```'
    expect(lessonSteps(code)).toEqual([code])
  })

  it('loses no text', () => {
    const body = `${text(200, 'a')}\n\n## B\n${text(200, 'b')}\n\n| x | y |\n|---|---|\n| 1 | 2 |\n\nFin.`
    expect(lessonSteps(body).join('\n\n').replace(/\s+/g, ' ')).toBe(body.replace(/\s+/g, ' '))
  })
})
