import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

import { test } from 'vitest'

const require = createRequire(import.meta.url)

test('the installed Vitest worker can resolve its jsdom environment after npm ci', () => {
  const workerRequire = createRequire(require.resolve('vitest/package.json'))

  assert.ok(workerRequire.resolve('jsdom'), 'Vitest must resolve the desktop DOM environment from its own package location')
})
