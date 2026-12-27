import { expect, test } from 'vitest'
import { figureFile } from './figures'

test('only the figures folder of the course is a figure', () => {
  expect(figureFile('figuras/clase-05-figura-1.svg')).toEqual({ name: 'clase-05-figura-1.svg', type: 'image/svg+xml' })
  for (const src of ['https://example.com/a.svg', 'figuras/../a.svg', 'figuras/a.html', 'otra/a.svg', undefined]) {
    expect(figureFile(src)).toBeNull()
  }
})
