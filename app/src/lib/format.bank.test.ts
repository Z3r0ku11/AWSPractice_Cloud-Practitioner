import { describe, expect, it } from 'vitest'
import { bankFigure, bankPhrase } from './format'

describe('bank size', () => {
  it('rounds a big bank down, and never claims more than it has', () => {
    expect(bankPhrase(912)).toBe('más de 900 preguntas para practicar')
    expect(bankFigure(912)).toBe('+900')
    expect(bankPhrase(900)).toBe('más de 800 preguntas para practicar')
  })
  it('gives the exact number of a small bank', () => {
    expect(bankPhrase(236)).toBe('236 preguntas para practicar')
    expect(bankFigure(180)).toBe('180')
  })
})
