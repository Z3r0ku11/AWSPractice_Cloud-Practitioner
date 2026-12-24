import { beforeEach, describe, expect, it } from 'vitest'
import {
  emptyExams,
  emptyProgress,
  exportProgress,
  importProgress,
  LEGACY_BANK,
  loadExams,
  loadFavorites,
  loadLegacyIndex,
  loadProgress,
  migrateLegacy,
  saveExams,
  saveFavorites,
  saveProgress,
  storageKey,
} from './storage'
import type { Progress } from '../types/progress'

const SCOPE = 'clf-c02-es@1.0.0'
const AT = '2026-12-01T10:15:00.000Z'

const progressWith = (id: string): Progress => ({
  ...emptyProgress('clf-c02'),
  stats: { [id]: { attempts: 1, correct: 1, consecutiveCorrect: 1, lastCorrect: true, lastAnsweredAt: AT } },
  history: [
    { id: `s-${id}`, mode: 'practice', selection: 'all', startedAt: AT, finishedAt: AT, total: 1, answered: 1, correct: 1, percent: 100 },
  ],
})

beforeEach(() => localStorage.clear())

describe('bank-scoped namespace', () => {
  it('builds cph:v1:<certId>:<bankId>@<version>:<kind> and keeps the legacy key unchanged', () => {
    expect(storageKey('clf-c02', 'progress')).toBe('cph:v1:clf-c02:progress')
    expect(storageKey('clf-c02', 'progress', SCOPE)).toBe(`cph:v1:clf-c02:${SCOPE}:progress`)
  })

  it('never mixes legacy results into the statistics of a new bank, and the other way round', () => {
    saveProgress(progressWith('old-q'))
    saveProgress(progressWith('new-q'), undefined, SCOPE)
    expect(Object.keys(loadProgress('clf-c02').stats)).toEqual(['old-q'])
    expect(Object.keys(loadProgress('clf-c02', undefined, SCOPE).stats)).toEqual(['new-q'])
    saveFavorites('clf-c02', ['x'])
    expect(loadFavorites('clf-c02', undefined, SCOPE)).toEqual([])
    saveExams({ ...emptyExams('clf-c02') }, undefined, SCOPE)
    expect(localStorage.getItem('cph:v1:clf-c02:exams')).toBeNull()
    expect(loadExams('clf-c02').history).toEqual([])
  })

  it('two versions of a bank have separate namespaces', () => {
    saveProgress(progressWith('v1-q'), undefined, 'clf-c02-es@1.0.0')
    expect(loadProgress('clf-c02', undefined, 'clf-c02-es@2.0.0').history).toEqual([])
  })

  it('imports only files of the same bank: legacy and other-bank exports are rejected without writing', () => {
    saveProgress(progressWith('old-q'))
    const legacyExport = exportProgress('clf-c02')
    expect(importProgress(legacyExport, 'clf-c02', undefined, SCOPE)).toMatchObject({ ok: false })
    expect(localStorage.getItem(`cph:v1:clf-c02:${SCOPE}:progress`)).toBeNull()

    saveProgress(progressWith('new-q'), undefined, SCOPE)
    const scopedExport = exportProgress('clf-c02', undefined, undefined, SCOPE)
    expect(JSON.parse(scopedExport).bank).toBe(SCOPE)
    expect(importProgress(scopedExport, 'clf-c02', undefined, 'clf-c02-es@2.0.0')).toMatchObject({ ok: false })
    expect(importProgress(scopedExport, 'clf-c02')).toMatchObject({ ok: false })
    expect(importProgress(scopedExport, 'clf-c02', undefined, SCOPE)).toEqual({ ok: true, certId: 'clf-c02' })
  })

  it('rejects an import file with a malformed bank value', () => {
    const file = JSON.parse(exportProgress('clf-c02', undefined, undefined, SCOPE))
    file.bank = '../../x'
    expect(importProgress(JSON.stringify(file), 'clf-c02', undefined, SCOPE)).toMatchObject({ ok: false })
  })
})

describe('legacy migration', () => {
  it('tags valid legacy progress and exams as bank "legacy" without changing or deleting the originals', () => {
    saveProgress(progressWith('old-q'))
    saveExams({ ...emptyExams('clf-c02') })
    const before = { p: localStorage.getItem('cph:v1:clf-c02:progress'), e: localStorage.getItem('cph:v1:clf-c02:exams') }
    const index = migrateLegacy(['clf-c02', 'aif-c01'])
    expect(index.certs['clf-c02']).toEqual({ bank: LEGACY_BANK, progress: true, exams: true, sessions: 1, examRecords: 0 })
    expect(index.certs['aif-c01']).toBeUndefined()
    expect(localStorage.getItem('cph:v1:clf-c02:progress')).toBe(before.p)
    expect(localStorage.getItem('cph:v1:clf-c02:exams')).toBe(before.e)
    expect(loadLegacyIndex().certs['clf-c02'].bank).toBe(LEGACY_BANK)
    // idempotent
    expect(migrateLegacy(['clf-c02', 'aif-c01'])).toEqual(index)
  })

  it('ignores malformed legacy entries (untrusted) and keeps them untouched', () => {
    localStorage.setItem('cph:v1:clf-c02:progress', '{"version":1,"certId":"clf-c02","stats":{"q":{"attempts":-1}},"history":[]}')
    localStorage.setItem('cph:v1:aif-c01:exams', 'not json')
    localStorage.setItem('cph:v1:saa-c03:progress', JSON.stringify({ version: 1, certId: 'other', stats: {}, history: [] }))
    const index = migrateLegacy(['clf-c02', 'aif-c01', 'saa-c03'])
    expect(index.certs).toEqual({})
    expect(localStorage.getItem('cph:v1:aif-c01:exams')).toBe('not json')
  })

  it('treats a corrupt legacy index as empty', () => {
    localStorage.setItem('cph:v1:global:legacy', '{"version":1,"bank":"legacy","certs":{"clf-c02":{"bank":"x"}}}')
    expect(loadLegacyIndex().certs).toEqual({})
    localStorage.setItem('cph:v1:global:legacy', 'zzz')
    expect(loadLegacyIndex().certs).toEqual({})
  })

  it('does not touch the stored language preference', () => {
    localStorage.setItem('cph:v1:global:language', '"es-419"')
    migrateLegacy(['clf-c02'])
    expect(localStorage.getItem('cph:v1:global:language')).toBe('"es-419"')
  })
})
