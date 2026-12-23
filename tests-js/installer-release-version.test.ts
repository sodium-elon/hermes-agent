import assert from 'node:assert/strict'
import fs from 'node:fs'

import { test } from 'vitest'

const installer = new URL('../apps/bootstrap-installer/', import.meta.url)
const json = (file: string) => JSON.parse(fs.readFileSync(new URL(file, installer), 'utf8'))

test('bootstrap installer npm, Tauri, and Cargo release versions match', () => {
  const version = json('package.json').version
  const cargo = fs.readFileSync(new URL('src-tauri/Cargo.toml', installer), 'utf8')
  const packageSection = cargo.split('[package]')[1]?.split(/\n\[/)[0]
  const cargoVersion = packageSection?.match(/^version\s*=\s*"([^"]+)"/m)?.[1]

  assert.equal(json('src-tauri/tauri.conf.json').version, version)
  assert.equal(cargoVersion, version)
})
