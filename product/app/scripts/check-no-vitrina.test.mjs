import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { VITRINA_MARKER, vitrinaLeaks } from './check-no-vitrina.mjs';

test('falla si la vitrina entró a un paquete de producción y la deja pasar en QA', () => {
  const dir = mkdtempSync(join(tmpdir(), 'maca-no-vitrina-'));
  try {
    mkdirSync(join(dir, '_expo/static/js/web'), { recursive: true });
    writeFileSync(join(dir, '_expo/static/js/web/index.js'), 'console.log("Bienvenida")');
    assert.deepEqual(vitrinaLeaks(dir, undefined), []);
    writeFileSync(join(dir, '_expo/static/js/web/entry.js'), `x("${VITRINA_MARKER}")`);
    assert.equal(vitrinaLeaks(dir, undefined).length, 1);
    assert.equal(vitrinaLeaks(dir, '0').length, 1);
    assert.deepEqual(vitrinaLeaks(dir, '1'), []);
    writeFileSync(join(dir, '_expo/static/js/web/entry.js'), 'x("Vitrina \\u00b7 sistema base")');
    assert.equal(vitrinaLeaks(dir, undefined).length, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
