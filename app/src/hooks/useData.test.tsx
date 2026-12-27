import { StrictMode } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearDataCache, useBank, useCatalogCounts } from './useData'
import { makeBank } from '../test/fixtures'

function bankResponse(certId: string) {
  return { ok: true, status: 200, json: async () => ({ certificationId: certId, contentVersion: '1.0.0', count: 2, questions: makeBank(2).map((q) => ({ ...q, certificationId: certId })) }) }
}

afterEach(() => {
  clearDataCache()
  vi.unstubAllGlobals()
})

describe('useBank', () => {
  it('goes loading -> ready with a single request, also under StrictMode', async () => {
    const fetchMock = vi.fn(async () => bankResponse('clf-c02'))
    vi.stubGlobal('fetch', fetchMock)
    const { result, rerender } = renderHook(() => useBank('clf-c02', null, 'clf-c02'), { wrapper: StrictMode })
    expect(result.current.status).toBe('loading')
    await waitFor(() => expect(result.current.status).toBe('ready'))
    rerender()
    rerender()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('error path: reports the error without refetching on re-render, then retry recovers', async () => {
    let fail = true
    const fetchMock = vi.fn(async () => (fail ? { ok: false, status: 500, json: async () => ({}) } : bankResponse('clf-c02')))
    vi.stubGlobal('fetch', fetchMock)
    const { result, rerender } = renderHook(() => useBank('clf-c02', null, 'clf-c02'))
    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current).toMatchObject({ status: 'error', message: expect.stringContaining('500') })
    rerender()
    rerender()
    expect(fetchMock).toHaveBeenCalledTimes(1)

    fail = false
    act(() => result.current.retry())
    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('is idle without a bank id and ignores a stale response after switching certification', async () => {
    let releaseFirst!: () => void
    const gate = new Promise<void>((r) => (releaseFirst = r))
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.includes('clf-c02')) await gate
        return bankResponse(url.includes('clf-c02') ? 'clf-c02' : 'aif-c01')
      }),
    )
    const { result, rerender } = renderHook(({ id }: { id: string | null }) => useBank(id, null, id ?? undefined), {
      initialProps: { id: 'clf-c02' as string | null },
    })
    rerender({ id: 'aif-c01' })
    await waitFor(() => expect(result.current.status).toBe('ready'))
    releaseFirst()
    await act(async () => {
      await gate
    })
    expect(result.current.status === 'ready' && result.current.data.certificationId).toBe('aif-c01')
    rerender({ id: null })
    expect(result.current.status).toBe('idle')
  })
})

describe('useCatalogCounts', () => {
  it('error path then retry', async () => {
    let fail = true
    const fetchMock = vi.fn(async () =>
      fail ? { ok: false, status: 503, json: async () => ({}) } : { ok: true, status: 200, json: async () => ({ certifications: {} }) },
    )
    vi.stubGlobal('fetch', fetchMock)
    const { result, rerender } = renderHook(() => useCatalogCounts())
    await waitFor(() => expect(result.current.status).toBe('error'))
    rerender()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    fail = false
    act(() => result.current.retry())
    await waitFor(() => expect(result.current.status).toBe('ready'))
  })
})
