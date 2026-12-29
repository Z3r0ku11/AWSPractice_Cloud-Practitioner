import { expect, it } from 'vitest'
import { embedUrl, parseVideos } from './freeVideos'

it('reads the video of each course and drops what is not a YouTube id', () => {
  const videos = parseVideos('pmp-201:abcDEF_-123, capm-101:short,x:https://evil.example')
  expect([...videos]).toEqual([['pmp-201', 'abcDEF_-123']])
  expect(parseVideos(undefined).size).toBe(0)
})

it('uses the privacy-enhanced player', () => {
  expect(embedUrl('abcDEF_-123')).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/embed\/abcDEF_-123\?/)
})
