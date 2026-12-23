import { expect, test } from 'vitest'

import sliceAnsi from './sliceAnsi.js'

test('column clipping ignores non-styling OSC control tokens', () => {
  expect(sliceAnsi('a\u001b]0;maintenance\u0007b', 0, 2)).toBe('ab')
})
