import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const BASE = {
  'index.html': '<!doctype html><title>v1</title><script src="asset.js"></script>',
  '_headers': '/*\n  X-Offline-Policy: one\n',
  'asset.js': 'console.log("asset-v1");\n',
};

const build = (overrides = {}) => {
  const tempRoot = mkdtempSync(join(tmpdir(), 'offline-policy-'));
  const dist = join(tempRoot, 'dist');
  mkdirSync(dist);
  for (const [name, text] of Object.entries({ ...BASE, ...overrides })) {
    if (text !== null) writeFileSync(join(dist, name), text);
  }
  execFileSync(process.execPath, [fileURLToPath(new URL('./build-service-worker.mjs', import.meta.url))], { cwd: tempRoot, stdio: 'pipe' });
  return readFileSync(join(dist, 'sw.js'), 'utf8');
};

const revisions = (sw) => {
  const prop = (object, key) => object.match(new RegExp(`[{,]\\s*["']?${key}["']?\\s*:\\s*(["'])([^"']+)\\1`))?.[2];
  return new Map([...sw.matchAll(/\{[^{}]*\}/g)]
    .map((m) => ({ url: prop(m[0], 'url'), revision: prop(m[0], 'revision') }))
    .filter((e) => e.url && e.revision)
    .map((e) => [e.url, e.revision]));
};

test('offline policy build revisions and required inputs', () => {
  const base = revisions(build());
  assert.ok(base.has('index.html'));
  assert.ok(base.has('asset.js'));
  for (const revision of base.values()) assert.match(revision, /^[0-9a-f]+$/i);
  assert.equal([...base.keys()].some((url) => /(^|\/)_headers$/.test(url)), false);

  const repeat = revisions(build());
  assert.equal(repeat.get('index.html'), base.get('index.html'));
  assert.equal(repeat.get('asset.js'), base.get('asset.js'));

  const headersChanged = revisions(build({ _headers: '/*\n  X-Offline-Policy: two\n' }));
  assert.match(headersChanged.get('index.html'), /^[0-9a-f]+$/i);
  assert.notEqual(headersChanged.get('index.html'), base.get('index.html'));
  assert.equal(headersChanged.get('asset.js'), base.get('asset.js'));

  const htmlChanged = revisions(build({ 'index.html': '<!doctype html><title>v2</title><script src="asset.js"></script>' }));
  assert.match(htmlChanged.get('index.html'), /^[0-9a-f]+$/i);
  assert.notEqual(htmlChanged.get('index.html'), base.get('index.html'));
  assert.equal(htmlChanged.get('asset.js'), base.get('asset.js'));

  const failed = (error) => typeof error.status === 'number' && error.status !== 0;
  assert.throws(() => build({ _headers: null }), failed);
  assert.throws(() => build({ 'index.html': null }), failed);
});
