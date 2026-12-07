import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { makeMulti, makeQuestion } from '../test/fixtures'
import { isQuestion, loadBank, loadCatalogCounts, parseBank } from './bankService'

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

describe('loadBank / loadCatalogCounts', () => {
  it('fetches from the data folder and validates', async () => {
    const urls: string[] = []
    const fetchFn = async (u: string) => {
      urls.push(u)
      return { ok: true, status: 200, json: async () => readData('saa-c03') }
    }
    const bank = await loadBank('saa-c03', fetchFn)
    expect(urls[0]).toMatch(/data\/saa-c03\.json$/)
    expect(bank.questions).toHaveLength(520)
    expect(bank.skipped).toBe(0)
  })

  it('rejects on HTTP errors', async () => {
    const fetchFn = async () => ({ ok: false, status: 404, json: async () => ({}) })
    await expect(loadBank('clf-c02', fetchFn)).rejects.toThrow(/404/)
    await expect(loadCatalogCounts(fetchFn)).rejects.toThrow(/404/)
  })
})

describe('generated banks in public/data', () => {
  const counts = readData('catalog-counts').certifications

  it.each(['clf-c02', 'aif-c01', 'saa-c03', 'pmp-2026'])('%s passes the runtime shape check with the cataloged count', (id) => {
    const bank = parseBank(readData(id), id)
    expect(bank.skipped).toBe(0)
    expect(bank.questions.length).toBe(counts[id].total)
    expect(bank.questions.every((q) => q.publicationStatus === 'authorized')).toBe(true)
  })

  it('reports the real counts', () => {
    expect(counts['clf-c02'].total).toBe(1438)
    expect(counts['aif-c01'].total).toBe(409)
    expect(counts['saa-c03'].total).toBe(520)
    // The PMP bank grows with authored batches, so its count is compared with the published file instead of a constant.
    expect(counts['pmp-2026'].total).toBe(parseBank(readData('pmp-2026'), 'pmp-2026').questions.length)
    expect(counts['pmp-2026'].total).toBeGreaterThan(0)
  })
})
