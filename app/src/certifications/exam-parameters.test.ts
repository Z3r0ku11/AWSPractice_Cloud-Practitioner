import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { getCertification } from './index'

type Row = {
  id: string
  questionCount: number | null
  durationMinutes: number | null
  passingScore: number | null
}

const num = (s: string): number | null => (s === 'null' ? null : Number(s))

function recorded(): Row[] {
  const md = readFileSync(resolve(__dirname, '../../../docs/exam-parameters.md'), 'utf8')
  return md
    .split('\n')
    .map((l) => l.split('|').map((c) => c.trim()))
    .filter((c) => c.length > 5 && /^(clf-c02|aif-c01|saa-c03|pmp-2026)$/.test(c[1]) && /^(\d+|null)$/.test(c[2]))
    .map((c) => ({
      id: c[1],
      questionCount: num(c[2]),
      durationMinutes: num(c[3]),
      passingScore: num(c[4]),
    }))
}

describe('exam parameters recorded in docs/exam-parameters.md', () => {
  const rows = recorded()

  it('records all four certifications', () => {
    expect(rows.map((r) => r.id)).toEqual(['clf-c02', 'aif-c01', 'saa-c03', 'pmp-2026'])
  })

  it.each(['clf-c02', 'aif-c01', 'saa-c03', 'pmp-2026'])('config for %s equals the recorded values', (id) => {
    const row = rows.find((r) => r.id === id)!
    const exam = getCertification(id)!.exam
    expect(exam).toEqual({
      questionCount: row.questionCount,
      durationMinutes: row.durationMinutes,
      passingScore: row.passingScore,
    })
  })

  it('keeps unverified values null instead of guessing', () => {
    expect(getCertification('clf-c02')!.exam!.durationMinutes).toBeNull()
    expect(getCertification('saa-c03')!.exam!.durationMinutes).toBeNull()
    expect(getCertification('pmp-2026')!.exam!.passingScore).toBeNull()
  })
})
