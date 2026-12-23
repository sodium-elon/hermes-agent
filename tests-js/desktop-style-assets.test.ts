import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { test } from 'vitest'

const stylesheet = fileURLToPath(new URL('../apps/desktop/src/styles.css', import.meta.url))

test('desktop stylesheet only references existing local assets', () => {
  const css = fs.readFileSync(stylesheet, 'utf8')
  const references = [...css.matchAll(/url\(['"]?(\.[^'"\s)]+)['"]?\)/g)]

  assert.ok(references.length > 0, 'expected bundled terminal font assets')

  for (const [, reference] of references) {
    assert.ok(fs.existsSync(path.resolve(path.dirname(stylesheet), reference!)), `Missing desktop stylesheet asset: ${reference}`)
  }
})

test('desktop font utility consumers resolve to a declared local face', () => {
  const css = fs.readFileSync(stylesheet, 'utf8')
  const faces = new Set([...css.matchAll(/font-family:\s*['"]([^'"]+)['"]/g)].map((match) => match[1]))
  const sourceRoot = path.dirname(stylesheet)
  const components = fs.readdirSync(sourceRoot, { recursive: true, encoding: 'utf8' }).filter((entry) => entry.endsWith('.tsx'))
  assert.ok(components.length > 0, 'expected desktop component consumers')

  for (const component of components) {
    const source = fs.readFileSync(path.join(sourceRoot, component), 'utf8')

    for (const [, family] of source.matchAll(/font-\[['"]([^'"]+)['"]\]/g)) {
      assert.ok(faces.has(family), `Unresolved desktop font ${family} in ${component}; use the theme stack or bundle its face`)
    }
  }
})
