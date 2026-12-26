import { describe, expect, it } from 'vitest'
import { lessonKind, lessonNumbers, lessonTitle } from './courseItems'
import type { CourseModule } from './types'

const lesson = (lessonId: string, title: string) => ({ lessonId, title, estimatedMinutes: 5, body: '' })

describe('course items', () => {
  it('removes the code of the source from the title, and nothing else', () => {
    expect(lessonTitle('1.2b Conversar cuando hay tensión')).toBe('Conversar cuando hay tensión')
    expect(lessonTitle('1.1 Una visión')).toBe('Una visión')
    expect(lessonTitle('5 porqués')).toBe('5 porqués')
  })

  it('numbers the classes through the modules and leaves workshops out', () => {
    const modules: CourseModule[] = [
      { moduleId: 'm0', title: '', summary: '', lessons: [lesson('a', '0.1 A'), lesson('t', 'Taller 1. Equipo')] },
      { moduleId: 'm1', title: '', summary: '', lessons: [lesson('b', '1.1 B')] },
    ]
    expect([...lessonNumbers(modules)]).toEqual([['a', 1], ['b', 2]])
    expect(lessonKind({ title: 'Caso', kind: 'workshop' })).toBe('workshop')
  })
})
