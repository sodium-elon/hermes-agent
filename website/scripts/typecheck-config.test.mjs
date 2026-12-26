import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const website = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const compiler = resolve(website, 'node_modules/.bin/tsc');

test('website declares the accepted source-release Node requirement', () => {
  const root = JSON.parse(readFileSync(resolve(website, '../package.json'), 'utf8'));
  const docs = JSON.parse(readFileSync(resolve(website, 'package.json'), 'utf8'));
  assert.equal(docs.engines.node, root.engines.node);
});

// Security patch maintenance stays on the reviewed Mermaid major. The
// upstream parent accepts newer majors, but those require separate review.
test('website keeps the reviewed Mermaid major while applying security patches', () => {
  const parent = createRequire(resolve(website, 'node_modules/@docusaurus/theme-mermaid/package.json'));
  const entry = parent.resolve('mermaid');
  const mermaid = JSON.parse(readFileSync(resolve(dirname(entry), '../package.json'), 'utf8'));
  assert.match(mermaid.version, /^11\./);
});

// Use the public CLI: TypeScript 7 no longer exports the legacy compiler API.
function tsc(args) {
  const result = spawnSync(compiler, args, {
    cwd: website, encoding: 'utf8', timeout: 60_000,
  });
  assert.equal(result.error, undefined);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  return result.stdout;
}

test('website config typechecks with its compiler and preserves @site resolution', () => {
  const config = JSON.parse(tsc(['-p', website, '--showConfig']));
  assert.equal(config.compilerOptions.baseUrl ?? undefined, undefined);
  assert.deepEqual(config.compilerOptions.paths['@site/*'], ['./*']);
  // The actual website includes @site imports; checking it exercises resolution
  // as well as the React JSX namespace, without suppressing any diagnostics.
  tsc(['-p', website, '--noEmit']);
});
