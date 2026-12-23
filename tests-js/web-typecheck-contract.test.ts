import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { test } from 'vitest'

const root = fileURLToPath(new URL('../', import.meta.url))

test('dashboard canonical typecheck checks referenced projects rather than an empty root', () => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'hermes-typecheck-contract-'))

  try {
    fs.mkdirSync(path.join(fixture, 'app'))
    fs.writeFileSync(path.join(fixture, 'tsconfig.json'), JSON.stringify({ files: [], references: [{ path: './app' }] }))
    fs.writeFileSync(path.join(fixture, 'app/tsconfig.json'), JSON.stringify({ compilerOptions: { composite: true, noEmit: true }, include: ['*.ts'] }))
    const source = path.join(fixture, 'app/index.ts')
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'web/package.json'), 'utf8'))
    const [binary, ...args] = manifest.scripts.typecheck.split(/\s+/)
    assert.equal(binary, 'tsc')
    const command = [path.join(root, 'node_modules/typescript/bin/tsc'), ...args]
    const check = () => spawnSync(process.execPath, command, { cwd: fixture, encoding: 'utf8', timeout: 15_000 })
    fs.writeFileSync(source, 'export const label: string = 42\n')
    const bad = check()
    assert.equal(bad.error, undefined)
    assert.notEqual(bad.status, 0, 'typecheck silently skipped a referenced project with a real type error')
    assert.match(bad.stdout + bad.stderr, /not assignable/)
    fs.writeFileSync(source, 'export const label: string = "valid"\n')
    const good = check()
    assert.equal(good.error, undefined)
    assert.equal(good.status, 0, good.stdout + good.stderr)
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true })
  }
})
