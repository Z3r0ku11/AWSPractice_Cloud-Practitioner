import { describe, expect, it } from 'vitest'
import {
  FORMULA_IDS,
  acFromCv,
  bacFromEv,
  cpi,
  cv,
  eacAtypical,
  eacCombined,
  eacTypical,
  emv,
  etc,
  ev,
  formatAnswer,
  generateScenario,
  isCorrect,
  parseNumber,
  pert,
  pv,
  schedule,
  spi,
  sv,
  tcpiBac,
  tcpiEac,
  vac,
} from './index'

describe('earned value math', () => {
  // BAC 100 000, 40 % planned, 30 % complete, AC 36 000.
  const bac = 100_000
  const PV = pv(bac, 0.4)!
  const EV = ev(bac, 0.3)!
  const AC = 36_000
  it('computes PV, EV, AC and BAC', () => {
    expect(PV).toBe(40_000)
    expect(EV).toBe(30_000)
    expect(acFromCv(30_000, -6_000)).toBe(36_000)
    expect(bacFromEv(30_000, 0.3)).toBe(100_000)
  })
  it('computes variances and indices', () => {
    expect(cv(EV, AC)).toBe(-6_000)
    expect(sv(EV, PV)).toBe(-10_000)
    expect(cpi(EV, AC)).toBeCloseTo(0.8333, 4)
    expect(spi(EV, PV)).toBe(0.75)
  })
  it('computes the three EAC variants, ETC and VAC', () => {
    expect(eacTypical(bac, cpi(EV, AC)!)).toBeCloseTo(120_000, 6)
    expect(eacAtypical(bac, EV, AC)).toBe(106_000)
    // AC + (BAC − EV) / (CPI × SPI) = 36 000 + 70 000 / 0.625
    expect(eacCombined(bac, EV, AC, cpi(EV, AC)!, spi(EV, PV)!)).toBeCloseTo(148_000, 6)
    expect(etc(120_000, AC)).toBe(84_000)
    expect(vac(bac, 120_000)).toBe(-20_000)
  })
  it('computes TCPI against BAC and against EAC', () => {
    expect(tcpiBac(bac, EV, AC)).toBeCloseTo(70_000 / 64_000, 10)
    expect(tcpiEac(bac, EV, AC, 120_000)).toBeCloseTo(70_000 / 84_000, 10)
    expect(tcpiBac(bac, EV, bac)).toBeNull() // BAC = AC: division by zero
  })
  it('returns null instead of 0 or Infinity for undefined results', () => {
    expect(cpi(10, 0)).toBeNull()
    expect(spi(10, 0)).toBeNull()
    expect(bacFromEv(10, 0)).toBeNull()
    expect(eacTypical(10, 0)).toBeNull()
    expect(pv(Number.NaN, 0.5)).toBeNull()
    expect(cv(Number.POSITIVE_INFINITY, 1)).toBeNull()
  })
})

describe('PERT and EMV', () => {
  it('computes the three-point estimate and its deviation', () => {
    const r = pert(4, 6, 14)!
    expect(r.expected).toBeCloseTo(7, 10) // (4 + 24 + 14) / 6
    expect(r.stdDev).toBeCloseTo(10 / 6, 10)
    expect(r.variance).toBeCloseTo(100 / 36, 10)
  })
  it('rejects inconsistent estimates', () => {
    expect(pert(5, 4, 9)).toBeNull()
    expect(pert(1, 5, 4)).toBeNull()
    expect(pert(Number.NaN, 2, 3)).toBeNull()
  })
  it('sums probability × impact with threats negative and opportunities positive', () => {
    expect(
      emv([
        { probability: 0.3, impact: -20_000 },
        { probability: 0.1, impact: -50_000 },
        { probability: 0.2, impact: 15_000 },
      ]),
    ).toBeCloseTo(-8_000, 8)
    expect(emv([])).toBe(0)
    expect(emv([{ probability: 1.2, impact: 1 }])).toBeNull()
  })
})

describe('critical path and float', () => {
  // A(3) -> B(4), A -> C(2), B & C -> D(5)
  const net = [
    { id: 'A', duration: 3, predecessors: [] },
    { id: 'B', duration: 4, predecessors: ['A'] },
    { id: 'C', duration: 2, predecessors: ['A'] },
    { id: 'D', duration: 5, predecessors: ['B', 'C'] },
  ]
  it('finds the critical path, project duration and float', () => {
    const s = schedule(net)!
    expect(s.duration).toBe(12)
    expect(s.criticalPath).toEqual(['A', 'B', 'D'])
    const c = s.activities.find((a) => a.id === 'C')!
    expect(c).toMatchObject({ earlyStart: 3, earlyFinish: 5, lateStart: 5, lateFinish: 7, float: 2, critical: false })
  })
  it('does not depend on the order in which activities are listed', () => {
    expect(schedule([...net].reverse())!.duration).toBe(12)
  })
  it('rejects cycles, unknown predecessors, duplicates and empty networks', () => {
    expect(schedule([])).toBeNull()
    expect(schedule([{ id: 'A', duration: 1, predecessors: ['B'] }, { id: 'B', duration: 1, predecessors: ['A'] }])).toBeNull()
    expect(schedule([{ id: 'A', duration: 1, predecessors: ['Z'] }])).toBeNull()
    expect(schedule([{ id: 'A', duration: 1, predecessors: [] }, { id: 'A', duration: 2, predecessors: [] }])).toBeNull()
    expect(schedule([{ id: 'A', duration: -1, predecessors: [] }])).toBeNull()
  })
})

describe('seeded scenarios', () => {
  it('are reproducible for a formula and seed, and vary between seeds', () => {
    for (const id of FORMULA_IDS) {
      expect(generateScenario(id, 42)).toEqual(generateScenario(id, 42))
    }
    const statements = new Set(Array.from({ length: 20 }, (_, i) => generateScenario('PV', i + 1).statement))
    expect(statements.size).toBeGreaterThan(5)
  })
  it('always have a finite answer, a solution and Spanish text, for many seeds', () => {
    for (const id of FORMULA_IDS) {
      for (let seed = 1; seed <= 200; seed += 1) {
        const s = generateScenario(id, seed)
        expect(Number.isFinite(s.answer)).toBe(true)
        expect(s.steps.length).toBeGreaterThan(0)
        expect(s.question).toMatch(/^¿.+\?/)
        expect(isCorrect(s, s.answer)).toBe(true)
      }
    }
  })
  it('match the formula functions', () => {
    // Re-derive each answer from the numbers stated in the scenario text.
    const s = generateScenario('CPI', 3)
    const [evText, acText] = [...s.statement.matchAll(/\$([\d.]+)/g)].map((m) => Number(m[1].replace(/\./g, '')))
    expect(s.answer).toBeCloseTo(cpi(evText, acText)!, 10)
    const t = generateScenario('SV', 9)
    const [evT, pvT] = [...t.statement.matchAll(/\$([\d.]+)/g)].map((m) => Number(m[1].replace(/\./g, '')))
    expect(t.answer).toBe(sv(evT, pvT))
  })
  it('network scenarios agree with the scheduler and always have a non-critical activity for float', () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const cp = generateScenario('RUTA_CRITICA', seed)
      expect(cp.answer).toBe(schedule(cp.network!)!.duration)
      const fl = generateScenario('HOLGURA', seed)
      expect(fl.answer).toBeGreaterThan(0)
      const id = fl.question.match(/actividad (\w)/)![1]
      expect(schedule(fl.network!)!.activities.find((a) => a.id === id)!.float).toBe(fl.answer)
    }
  })
})

describe('answer checking', () => {
  it('parses decimal comma, decimal point and rejects text', () => {
    expect(parseNumber('0,83')).toBe(0.83)
    expect(parseNumber(' 12.5 ')).toBe(12.5)
    expect(parseNumber('−4000')).toBe(-4000)
    expect(parseNumber('')).toBeNull()
    expect(parseNumber('12abc')).toBeNull()
    expect(parseNumber('1e3')).toBeNull()
  })
  it('accepts the answer rounded to the requested decimals only', () => {
    const idx = { answer: 0.8333333, decimals: 2 }
    expect(isCorrect(idx, 0.83)).toBe(true)
    expect(isCorrect(idx, 0.84)).toBe(false)
    expect(isCorrect(idx, null)).toBe(false)
    expect(isCorrect({ answer: 120000.4, decimals: 0 }, 120000)).toBe(true)
    expect(isCorrect({ answer: 120000.4, decimals: 0 }, 120001)).toBe(false)
  })
  it('formats answers with unit', () => {
    expect(formatAnswer({ answer: 0.8333, decimals: 2, unit: 'índice' })).toBe('0,83')
    expect(formatAnswer({ answer: 5, decimals: 0, unit: 'días' })).toBe('5 días')
    expect(formatAnswer({ answer: 4000, decimals: 0, unit: 'USD' })).toBe('$4000')
  })
})
