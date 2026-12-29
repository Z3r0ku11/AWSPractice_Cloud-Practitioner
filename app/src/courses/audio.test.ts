import { expect, test } from 'vitest'
import { audioLength } from './audio'

test('length of a narration', () => {
  expect(audioLength(147.8)).toBe('2 min 28 s')
  expect(audioLength(119.7)).toBe('2 min')
  expect(audioLength(41)).toBe('41 s')
})
