import { beforeEach, describe, expect, it } from 'vitest'
import { computeMetrics } from '../engines/analytics'
import { makeBank } from '../test/fixtures'
import { LEGACY_BANK, loadProgress, migrateLegacy, storageKey } from './storage'

const SCOPE = 'clf-es@1'
const OLD_KEY = 'cph:v1:clf-c02:progress'
const OLD_VALUE = JSON.stringify({
  version: 1,
  certId: 'clf-c02',
  stats: {
    'clf-c02-legacy-1': { attempts: 3, correct: 2, consecutiveCorrect: 2, lastCorrect: true, lastAnsweredAt: '2026-12-01T10:15:00.000Z' },
  },
  history: [],
})

describe('old-format LocalStorage versus new-bank statistics', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem(OLD_KEY, OLD_VALUE)
  })

  it('keeps the new bank statistics null (Sin datos) after seeding and migrating old data', () => {
    migrateLegacy(['clf-c02'])
    const progress = loadProgress('clf-c02', undefined, SCOPE)
    expect(progress.stats).toEqual({})
    const m = computeMetrics(makeBank(10), progress.stats)
    expect(m.answered).toBe(0)
    expect(m.coverage).toBeNull()
    expect(m.performance).toBeNull()
    expect(m.mastery).toBeNull()
  })

  it('leaves the old keys byte-identical and writes nothing into the new-bank namespace', () => {
    migrateLegacy(['clf-c02'])
    expect(localStorage.getItem(OLD_KEY)).toBe(OLD_VALUE)
    expect(localStorage.getItem(storageKey('clf-c02', 'progress', SCOPE))).toBeNull()
    expect(LEGACY_BANK).toBe('legacy')
  })
})
