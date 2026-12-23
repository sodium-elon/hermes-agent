import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'

import { test } from 'vitest'

const root = new URL('../', import.meta.url)
const engine = JSON.parse(fs.readFileSync(new URL('package.json', root), 'utf8')).engines.node as string
const floor = engine.match(/^>=(\d+)\.(\d+)\.(\d+)$/)
assert.ok(floor, `Unsupported root Node engine: ${engine}`)
const floorParts = floor.slice(1).map(Number)
const versions = ['20.19.0', '20.99.0', '22.12.0', '22.18.99', '22.19.0', '22.19.1', '23.0.0', '24.12.0', '26.0.0', 'malformed']

const expected = (version: string) => {
  if (!/^\d+\.\d+\.\d+$/.test(version)) {return false}
  const parts = version.split('.').map(Number)

  for (let i = 0; i < 3; i++) {
    if (parts[i] !== floorParts[i]) {return parts[i] > floorParts[i]}
  }

  return true
}

function helper(file: string, pattern: RegExp): string {
  const source = fs.readFileSync(new URL(file, root), 'utf8')
  const match = source.match(pattern)
  assert.ok(match, `Could not extract helper from ${file}`)

  return match[0]
}

const env = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot }

test('Bash Node guard matches the root engine', () => {
  const body = helper('scripts/install.sh', /^node_satisfies_build\(\) \{[\s\S]*?^\}/m)
  const script = `${body}\nfor version in "$@"; do if node_satisfies_build "$version"; then echo yes; else echo no; fi; done\n`
  const result = spawnSync('bash', ['--noprofile', '--norc', '-c', script, 'test', ...versions], { encoding: 'utf8', env })
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(result.stdout.trim().split(/\r?\n/), versions.map(v => expected(v) ? 'yes' : 'no'))
})

const powershell = process.env.POWERSHELL_EXECUTABLE || (process.platform === 'win32' ? 'powershell' : 'pwsh')
const probe = spawnSync(powershell, ['-NoProfile', '-NonInteractive', '-Command', 'exit 0'], { encoding: 'utf8', env })
const psTest = probe.error && 'code' in probe.error && probe.error.code === 'ENOENT' && process.platform !== 'win32' && !process.env.POWERSHELL_EXECUTABLE ? test.skip : test

psTest('PowerShell Node guard matches the root engine (non-Windows skips only when PowerShell is unavailable)', () => {
  assert.equal(probe.status, 0, probe.error?.message || probe.stderr)
  const body = helper('scripts/install.ps1', /^function Test-NodeVersionOk \{[\s\S]*?^\}/m)
  const script = `${body}\n${versions.map(v => `if (Test-NodeVersionOk '${v}') { 'yes' } else { 'no' }`).join('\n')}\n`
  const result = spawnSync(powershell, ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8', env })
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(result.stdout.trim().split(/\r?\n/), versions.map(v => expected(v) ? 'yes' : 'no'))
})
