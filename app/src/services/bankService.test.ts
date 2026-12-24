import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { makeMulti, makeQuestion } from '../test/fixtures'
import { isQuestion, loadBank, loadCatalogCounts, parseBank, parseCatalogCounts } from './bankService'

const dataDir = resolve(__dirname, '../../public/data')
const readData = (name: string) => JSON.parse(readFileSync(resolve(dataDir, `${name}.json`), 'utf8'))

describe('isQuestion', () => {
  it('accepts valid single and multiple questions', () => {
    expect(isQuestion(makeQuestion('a'))).toBe(true)
    expect(isQuestion(makeMulti('b'))).toBe(true)
  })

  it('rejects malformed records', () => {
    const q = makeQuestion('a')
    expect(isQuestion(null)).toBe(false)
    expect(isQuestion({ ...q, questionId: '' })).toBe(false)
    expect(isQuestion({ ...q, correctAnswers: ['Z'] })).toBe(false)
    expect(isQuestion({ ...q, correctAnswers: [] })).toBe(false)
    expect(isQuestion({ ...q, questionType: 'multiple' })).toBe(false)
    expect(isQuestion({ ...q, options: [q.options[0]] })).toBe(false)
    expect(isQuestion({ ...q, options: [q.options[0], q.options[0]] })).toBe(false)
    expect(isQuestion({ ...q, domainId: 3 })).toBe(false)
    expect(isQuestion({ ...q, explanation: undefined })).toBe(false)
  })
})

describe('parseBank', () => {
  const env = (questions: unknown[]) => ({
    certificationId: 'clf-c02',
    contentVersion: '1.0.0',
    count: questions.length,
    questions,
  })

  it('keeps valid records and counts skipped ones', () => {
    const bank = parseBank(env([makeQuestion('a'), { bad: true }, makeQuestion('a'), makeQuestion('b')]), 'clf-c02')
    expect(bank.questions.map((q) => q.questionId)).toEqual(['a', 'b'])
    expect(bank.skipped).toBe(2)
  })

  it('drops records of another certification', () => {
    const bank = parseBank(env([makeQuestion('a', { certificationId: 'aif-c01' })]))
    expect(bank.questions).toHaveLength(0)
    expect(bank.skipped).toBe(1)
  })

  it('throws on a bad envelope or wrong certification', () => {
    expect(() => parseBank({})).toThrow()
    expect(() => parseBank([])).toThrow()
    expect(() => parseBank(env([]), 'aif-c01')).toThrow()
  })
})

describe('parseBank lifecycle and metadata', () => {
  const env = (extra: Record<string, unknown> = {}) => ({
    certificationId: 'clf-c02',
    contentVersion: '1.0.0',
    count: 1,
    questions: [makeQuestion('a')],
    ...extra,
  })
  it('defaults the language to es and reads bankId, bankVersion and lifecycle', () => {
    const plain = parseBank(env())
    expect(plain).toMatchObject({ language: 'es', bankId: null, bankVersion: null, lifecycle: 'ACTIVE' })
    const full = parseBank(env({ bankId: 'clf-c02-es', bankVersion: '2.0.0', language: 'es', lifecycle: 'ACTIVE' }))
    expect(full).toMatchObject({ bankId: 'clf-c02-es', bankVersion: '2.0.0', language: 'es' })
  })
  it.each(['INACTIVE', 'ARCHIVED', 'QUARANTINE'])('rejects a %s bank at the boundary', (lifecycle) => {
    expect(() => parseBank(env({ lifecycle }))).toThrow(/no está activo/)
  })
  it('rejects an unknown or non-string lifecycle', () => {
    expect(() => parseBank(env({ lifecycle: 'active' }))).toThrow()
    expect(() => parseBank(env({ lifecycle: 1 }))).toThrow()
  })
  it('rejects malformed metadata', () => {
    expect(() => parseBank(env({ bankVersion: 2 }))).toThrow()
    expect(() => parseBank(env({ language: '' }))).toThrow()
  })
})

describe('loadBank / loadCatalogCounts', () => {
  it('fetches data/<bankId>.json and validates it', async () => {
    const urls: string[] = []
    const fetchFn = async (u: string) => {
      urls.push(u)
      return {
        ok: true,
        status: 200,
        json: async () => ({ certificationId: 'saa-c03', contentVersion: '1.0.0', bankId: 'saa-c03-es', count: 1, questions: [makeQuestion('a', { certificationId: 'saa-c03' })] }),
      }
    }
    const bank = await loadBank('saa-c03-es', fetchFn, 'saa-c03')
    expect(urls[0]).toMatch(/data\/saa-c03-es\.json$/)
    expect(bank.questions).toHaveLength(1)
    expect(bank.skipped).toBe(0)
  })
  it('rejects a file whose bankId or certification differs from the request', async () => {
    const fetchFn = async () => ({
      ok: true,
      status: 200,
      json: async () => ({ certificationId: 'saa-c03', contentVersion: '1', bankId: 'other', count: 0, questions: [] }),
    })
    await expect(loadBank('saa-c03-es', fetchFn)).rejects.toThrow(/identificador/)
    await expect(loadBank('saa-c03-es', fetchFn, 'clf-c02')).rejects.toThrow(/certificación/)
  })
  it('rejects on HTTP errors', async () => {
    const fetchFn = async () => ({ ok: false, status: 404, json: async () => ({}) })
    await expect(loadBank('clf-c02', fetchFn)).rejects.toThrow(/404/)
    await expect(loadCatalogCounts(fetchFn)).rejects.toThrow(/404/)
  })
})

describe('parseCatalogCounts', () => {
  const active = { bankId: 'clf-c02-es', language: 'es', version: '1.0.0', lifecycle: 'ACTIVE', total: 3 }
  it('recomputes the total from ACTIVE banks only and drops inactive and malformed banks', () => {
    const counts = parseCatalogCounts({
      certifications: {
        'clf-c02': {
          total: 1441,
          byDomain: { D1: 3 },
          byType: { single: 3 },
          banks: [
            active,
            { bankId: 'clf-c02', language: 'en', version: '1.0.0', lifecycle: 'INACTIVE', total: 1438 },
            { bankId: 'x', version: '1', lifecycle: 'NOPE', total: 5 },
            { bankId: 'y', version: '1', lifecycle: 'ACTIVE', total: -1 },
            'junk',
          ],
        },
      },
    })
    expect(counts.certifications['clf-c02'].total).toBe(3)
    expect(counts.certifications['clf-c02'].banks).toEqual([active])
    expect(counts.certifications['clf-c02'].byDomain).toEqual({ D1: 3 })
  })
  it('accepts the old shape without banks as 0 active and a missing certification stays absent', () => {
    const counts = parseCatalogCounts({ certifications: { 'clf-c02': { total: 1438, byDomain: { D1: 1 }, byType: {} }, bad: 3 } })
    expect(counts.certifications['clf-c02']).toEqual({ total: 0, byDomain: {}, byType: {}, banks: [] })
    expect(counts.certifications.bad).toBeUndefined()
    expect(counts.certifications['aif-c01']).toBeUndefined()
  })
  it('rejects a malformed envelope', () => {
    expect(() => parseCatalogCounts(null)).toThrow()
    expect(() => parseCatalogCounts({})).toThrow()
  })
})

describe('generated public data (active Spanish banks only)', () => {
  const counts = parseCatalogCounts(readData('catalog-counts'))
  it.each(['clf-c02', 'aif-c01', 'saa-c03', 'pmp-2026'])('%s counts only active Spanish banks', (id) => {
    const banks = counts.certifications[id].banks
    expect(counts.certifications[id].total).toBe(banks.reduce((n, b) => n + b.total, 0))
    for (const b of banks) {
      expect(b.lifecycle).toBe('ACTIVE')
      expect(b.language).toBe('es')
      expect(b.bankId).not.toBe(id)
    }
  })
  it('does not publish legacy bank files', () => {
    for (const id of ['clf-c02', 'aif-c01', 'saa-c03', 'pmp-2026']) {
      expect(existsSync(resolve(dataDir, `${id}.json`))).toBe(false)
    }
    expect(existsSync(resolve(dataDir, 'i18n'))).toBe(false)
  })
})