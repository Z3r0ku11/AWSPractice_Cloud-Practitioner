import { describe, expect, it } from 'vitest'
import { lessonScreens, lessonSteps } from './lessonSteps'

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

describe('lessonScreens', () => {
  it('shows a full class one topic per screen, with the answers apart', () => {
    const body = '# Clase 5. X\n\n## Resultados\n\nA\n\n---\n\n### Introducción\nB\n\n---\n\n## 2. Valor\n\nC\n\n---\n\n**Pauta.** D\n\n---\n\nE\n\n---\n\n## 3. Riesgo\nF'
    expect(lessonScreens(body)).toEqual({
      byTopic: true,
      screens: [
        { title: 'Introducción', parts: [{ text: '## Resultados\n\nA\n\n### Introducción\n\nB', answer: false }] },
        {
          title: 'Valor',
          parts: [
            { text: '## 2. Valor\n\nC', answer: false },
            { text: '**Pauta.** D', answer: true },
            { text: 'E', answer: false },
          ],
        },
        { title: 'Riesgo', parts: [{ text: '## 3. Riesgo\n\nF', answer: false }] },
      ],
    })
  })

  it('keeps the short steps when the topics have no number', () => {
    expect(lessonScreens('## Uno\n\n---\n\n## Dos')).toEqual({ byTopic: false, screens: [{ parts: [{ text: '## Uno' }] }, { parts: [{ text: '## Dos' }] }] })
  })
})
