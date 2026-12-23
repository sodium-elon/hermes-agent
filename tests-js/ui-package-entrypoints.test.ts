import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { test } from 'vitest'

const root = fileURLToPath(new URL('../', import.meta.url))

function sourceFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const name = path.join(directory, entry.name)

    return entry.isDirectory() ? sourceFiles(name) : /\.(?:tsx?|css)$/.test(name) ? [name] : []
  })
}

test('every maintained UI package import resolves from its real consumer', () => {
  const imports: { file: string, specifier: string }[] = []

  for (const directory of ['web/src', 'apps/desktop/src', 'apps/bootstrap-installer/src']) {
    for (const file of sourceFiles(path.join(root, directory))) {
      const source = fs.readFileSync(file, 'utf8')

      for (const match of source.matchAll(/["'](@nous-research\/ui\/(?:ui|hooks|utils|styles)\/[^"']+)["']/g)) {
        imports.push({ file, specifier: match[1]! })
      }
    }
  }

  // UI 1.x exposes ESM-only conditions. Resolve from the actual consuming file,
  // not this test package: npm may validly nest UI under each app workspace.
  const result = spawnSync(process.execPath, ['--experimental-import-meta-resolve', '--input-type=module', '-e', `
    import fs from 'node:fs';
    import { fileURLToPath, pathToFileURL } from 'node:url';
    const missing = new Set();
    for (const {file, specifier} of JSON.parse(fs.readFileSync(0, 'utf8'))) {
      try {
        const resolved = import.meta.resolve(specifier, pathToFileURL(file).href);
        if (!fs.existsSync(fileURLToPath(resolved))) missing.add(specifier);
      } catch { missing.add(specifier); }
    }
    process.stdout.write(JSON.stringify([...missing].sort()));
  `], { input: JSON.stringify(imports), encoding: 'utf8' })

  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(JSON.parse(result.stdout), [])
})
