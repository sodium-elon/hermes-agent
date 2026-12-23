import assert from 'node:assert/strict'
import fs from 'node:fs'

import { test } from 'vitest'

test('desktop declares the macOS floor required by its Electron runtime', () => {
  const desktop = JSON.parse(fs.readFileSync(new URL('../apps/desktop/package.json', import.meta.url), 'utf8'))
  const electronMajor = Number(desktop.devDependencies.electron.split('.')[0])

  // Electron 44 and newer no longer run on macOS 12 (Monterey).
  if (electronMajor >= 44) {
    const minimum = desktop.build.mac.minimumSystemVersion
    assert.equal(typeof minimum, 'string', 'declare the desktop download compatibility floor')
    assert.ok(Number(minimum.split('.')[0]) >= 13, 'Electron 44+ requires macOS 13 or later')

    const guide = fs.readFileSync(new URL('../website/docs/user-guide/desktop.md', import.meta.url), 'utf8')
    assert.match(guide, /macOS 13 \(Ventura\) or later/, 'download guidance must expose the runtime requirement')
  }
})
