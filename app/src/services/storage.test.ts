import { beforeEach, describe, expect, it } from 'vitest'
import { createSession } from '../engines/quiz'
import { makeBank } from '../test/fixtures'
import type { Progress } from '../types/progress'
import {
  clearSession,
  emptyProgress,
  exportProgress,
  importProgress,
  loadFavorites,
  loadProgress,
  loadSession,
  loadSettings,
  saveFavorites,
  saveProgress,
  saveSession,
  saveSettings,
  storageKey,
} from './storage'

const NOW = new Date('2026-01-15T10:00:00.000Z')

function sampleProgress(certId: string): Progress {
  return {
    version: 1,
    certId,
    stats: {
      q1: {
        attempts: 3,
        correct: 2,
        consecutiveCorrect: 1,
        lastCorrect: true,
        lastAnsweredAt: NOW.toISOString(),
      },
    },
    history: [
      {
        id: 's1',
        mode: 'practice',
        selection: 'all',
        startedAt: NOW.toISOString(),
        finishedAt: NOW.toISOString(),
        total: 10,
        answered: 10,
        correct: 7,
        percent: 70,
      },
    ],
  }
}

beforeEach(() => localStorage.clear())

describe('storage keys', () => {
  it('uses the cph:v1:<certId>:<kind> namespace', () => {
    expect(storageKey('clf-c02', 'progress')).toBe('cph:v1:clf-c02:progress')
    saveProgress(sampleProgress('clf-c02'))
    saveFavorites('clf-c02', ['q1'])
    expect(Object.keys(localStorage).sort()).toEqual([
      'cph:v1:clf-c02:favorites',
      'cph:v1:clf-c02:progress',
    ])
  })
})

describe('persistence round-trip', () => {
  it('round-trips progress, favorites, settings and session', () => {
    const p = sampleProgress('clf-c02')
    expect(saveProgress(p)).toBe(true)
    expect(loadProgress('clf-c02')).toEqual(p)

    saveFavorites('clf-c02', ['q1', 'q2'])
    expect(loadFavorites('clf-c02')).toEqual(['q1', 'q2'])

    saveSettings({ theme: 'dark' })
    expect(loadSettings()).toEqual({ theme: 'dark' })

    const session = createSession({
      id: 's1',
      certId: 'clf-c02',
      mode: 'practice',
      selection: 'all',
      questions: makeBank(3),
      seed: 7,
      now: NOW,
    })
    saveSession(session)
    expect(loadSession('clf-c02')).toEqual(session)
    clearSession('clf-c02')
    expect(loadSession('clf-c02')).toBeNull()
  })

  it('returns defaults when nothing is stored', () => {
    expect(loadProgress('aif-c01')).toEqual(emptyProgress('aif-c01'))
    expect(loadFavorites('aif-c01')).toEqual([])
    expect(loadSession('aif-c01')).toBeNull()
    expect(loadSettings()).toEqual({ theme: 'system' })
  })
})

describe('corrupt data', () => {
  it('falls back to defaults on invalid JSON', () => {
    localStorage.setItem(storageKey('clf-c02', 'progress'), '{not json')
    localStorage.setItem(storageKey('clf-c02', 'session'), '[[[')
    localStorage.setItem(storageKey('clf-c02', 'favorites'), 'oops')
    localStorage.setItem(storageKey('global', 'settings'), '"x"')
    expect(loadProgress('clf-c02')).toEqual(emptyProgress('clf-c02'))
    expect(loadSession('clf-c02')).toBeNull()
    expect(loadFavorites('clf-c02')).toEqual([])
    expect(loadSettings()).toEqual({ theme: 'system' })
  })

  it('falls back to defaults on valid JSON with a wrong shape', () => {
    localStorage.setItem(
      storageKey('clf-c02', 'progress'),
      JSON.stringify({ version: 1, certId: 'clf-c02', stats: { q1: { attempts: -1 } }, history: [] }),
    )
    localStorage.setItem(storageKey('clf-c02', 'favorites'), JSON.stringify([1, 2]))
    expect(loadProgress('clf-c02')).toEqual(emptyProgress('clf-c02'))
    expect(loadFavorites('clf-c02')).toEqual([])
  })

  it('ignores progress stored under another certId', () => {
    localStorage.setItem(storageKey('clf-c02', 'progress'), JSON.stringify(sampleProgress('aif-c01')))
    expect(loadProgress('clf-c02')).toEqual(emptyProgress('clf-c02'))
  })
})

describe('certifications are independent', () => {
  it('does not mix data between certifications', () => {
    saveProgress(sampleProgress('clf-c02'))
    saveFavorites('clf-c02', ['q1'])
    expect(loadProgress('aif-c01')).toEqual(emptyProgress('aif-c01'))
    expect(loadFavorites('aif-c01')).toEqual([])
    saveFavorites('aif-c01', ['x'])
    expect(loadFavorites('clf-c02')).toEqual(['q1'])
  })
})

describe('export / import', () => {
  it('round-trips through export and import', () => {
    saveProgress(sampleProgress('clf-c02'))
    saveFavorites('clf-c02', ['q1'])
    const text = exportProgress('clf-c02', undefined, NOW)
    expect(JSON.parse(text)).toMatchObject({ version: 1, certId: 'clf-c02', exportedAt: NOW.toISOString() })

    localStorage.clear()
    expect(importProgress(text, 'clf-c02')).toEqual({ ok: true, certId: 'clf-c02' })
    expect(loadProgress('clf-c02')).toEqual(sampleProgress('clf-c02'))
    expect(loadFavorites('clf-c02')).toEqual(['q1'])
  })

  it('rejects bad input and writes nothing', () => {
    const good = JSON.parse(exportProgress('clf-c02', undefined, NOW))
    const cases: Record<string, string> = {
      'not json': 'nope',
      'wrong app': JSON.stringify({ ...good, app: 'other' }),
      'wrong version': JSON.stringify({ ...good, version: 2 }),
      'bad progress': JSON.stringify({ ...good, progress: { version: 1, certId: 'clf-c02', stats: 5, history: [] } }),
      'progress of another cert': JSON.stringify({ ...good, progress: sampleProgress('aif-c01') }),
      'bad favorites': JSON.stringify({ ...good, favorites: [1] }),
      'global namespace': JSON.stringify({ ...good, certId: 'global' }),
    }
    for (const [name, text] of Object.entries(cases)) {
      const r = importProgress(text)
      expect(r.ok, name).toBe(false)
    }
    expect(localStorage.length).toBe(0)
  })

  it('rejects a file from another certification when one is expected', () => {
    saveProgress(sampleProgress('aif-c01'))
    const text = exportProgress('aif-c01', undefined, NOW)
    localStorage.clear()
    expect(importProgress(text, 'clf-c02')).toEqual({
      ok: false,
      error: 'El archivo pertenece a otra certificación',
    })
    expect(localStorage.length).toBe(0)
  })
})
