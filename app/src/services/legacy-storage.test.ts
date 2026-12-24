import { beforeEach, describe, expect, it } from 'vitest'
import {
  emptyExams,
  emptyFlashcards,
  exportProgress,
  importProgress,
  loadExams,
  loadFavorites,
  loadFlashcards,
  loadProgress,
  loadSession,
  loadSettings,
  saveExams,
  saveFlashcards,
} from './storage'

// Literal copies of what v0.2.0-stage wrote to LocalStorage (Sprint 01 formats). They must keep loading.
const V020 = {
  'cph:v1:clf-c02:progress': JSON.stringify({
    version: 1,
    certId: 'clf-c02',
    stats: {
      'clf-c02-aws-ccp-trainer-0001': {
        attempts: 3,
        correct: 2,
        consecutiveCorrect: 2,
        lastCorrect: true,
        lastAnsweredAt: '2026-12-01T10:15:00.000Z',
      },
      'clf-c02-aws-ccp-trainer-0002': {
        attempts: 1,
        correct: 0,
        consecutiveCorrect: 0,
        lastCorrect: false,
        lastAnsweredAt: '2026-12-01T10:16:00.000Z',
      },
    },
    history: [
      {
        id: 'mj1x2k-1a2b3c',
        mode: 'practice',
        selection: 'all',
        startedAt: '2026-12-01T10:10:00.000Z',
        finishedAt: '2026-12-01T10:20:00.000Z',
        total: 10,
        answered: 10,
        correct: 7,
        percent: 70,
      },
      {
        id: 'mj1x9z-9z8y7x',
        mode: 'mock',
        selection: 'domain',
        startedAt: '2026-12-02T09:00:00.000Z',
        finishedAt: '2026-12-02T09:30:00.000Z',
        total: 0,
        answered: 0,
        correct: 0,
        percent: null,
      },
    ],
  }),
  'cph:v1:clf-c02:session': JSON.stringify({
    version: 1,
    id: 'mj1xaa-0001',
    certId: 'clf-c02',
    mode: 'mock',
    selection: 'smart-review',
    seed: 123456,
    startedAt: '2026-12-03T08:00:00.000Z',
    timeLimitSec: null,
    questionIds: ['clf-c02-aws-ccp-trainer-0001', 'clf-c02-aws-ccp-trainer-0002'],
    optionOrder: { 'clf-c02-aws-ccp-trainer-0001': ['B', 'A', 'C', 'D'], 'clf-c02-aws-ccp-trainer-0002': ['A', 'B'] },
    answers: { 'clf-c02-aws-ccp-trainer-0001': ['B'] },
    checked: [],
    marked: ['clf-c02-aws-ccp-trainer-0002'],
    currentIndex: 1,
    finishedAt: null,
  }),
  'cph:v1:clf-c02:favorites': JSON.stringify(['clf-c02-aws-ccp-trainer-0002']),
  'cph:v1:global:settings': JSON.stringify({ theme: 'dark' }),
}

describe('v0.2.0 LocalStorage data', () => {
  beforeEach(() => {
    localStorage.clear()
    for (const [k, v] of Object.entries(V020)) localStorage.setItem(k, v)
  })

  it('still loads progress, history, the saved session, favorites and settings', () => {
    const p = loadProgress('clf-c02')
    expect(Object.keys(p.stats)).toHaveLength(2)
    expect(p.history.map((h) => h.id)).toEqual(['mj1x2k-1a2b3c', 'mj1x9z-9z8y7x'])
    expect(p.history[1].percent).toBeNull() // null stays null, never 0
    const s = loadSession('clf-c02')
    expect(s?.currentIndex).toBe(1)
    expect(s?.marked).toEqual(['clf-c02-aws-ccp-trainer-0002'])
    expect(loadFavorites('clf-c02')).toEqual(['clf-c02-aws-ccp-trainer-0002'])
    expect(loadSettings().theme).toBe('dark')
  })

  it('gives empty defaults for the new exams and flashcards keys instead of failing', () => {
    expect(loadExams('clf-c02')).toEqual(emptyExams('clf-c02'))
    expect(loadFlashcards('clf-c02')).toEqual(emptyFlashcards('clf-c02'))
  })

  it('does not touch the old keys when the new ones are written', () => {
    saveExams(emptyExams('clf-c02'))
    saveFlashcards(emptyFlashcards('clf-c02'))
    for (const [k, v] of Object.entries(V020)) expect(localStorage.getItem(k)).toBe(v)
    const keys = Object.keys(localStorage)
    for (const k of keys) expect(k).toMatch(/^cph:v1:[a-z0-9-]+:[A-Za-z0-9_-]+$/)
  })

  it('imports a v0.2.0 export file and exports the same progress back', () => {
    const file = exportProgress('clf-c02')
    expect(JSON.parse(file)).toMatchObject({ app: 'certification-practice-hub', version: 1, certId: 'clf-c02' })
    localStorage.clear()
    expect(importProgress(file, 'clf-c02')).toEqual({ ok: true, certId: 'clf-c02' })
    expect(Object.keys(loadProgress('clf-c02').stats)).toHaveLength(2)
    expect(loadFavorites('clf-c02')).toHaveLength(1)
  })
})
