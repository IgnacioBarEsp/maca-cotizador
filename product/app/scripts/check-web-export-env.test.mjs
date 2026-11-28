import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./check-web-export-env.mjs', import.meta.url));
const firebase = 'EXPO_PUBLIC_FIREBASE_API_KEY';
const api = 'EXPO_PUBLIC_API_URL';
const configured = { [firebase]: 'clave-ficticia', [api]: 'https://qa.example.invalid' };

function check(variables) {
  const env = { ...process.env };
  delete env[firebase];
  delete env[api];
  return spawnSync(process.execPath, [script], { env: { ...env, ...variables }, encoding: 'utf8' });
}

describe('configuración de la exportación web para publicar', () => {
  it('permite ambas variables presentes sin imprimir sus valores', () => {
    const result = check(configured);
    assert.equal(result.status, 0);
    assert.equal(result.stdout + result.stderr, '');
  });

  for (const [variables, missing, present] of [
    [{ [api]: configured[api] }, firebase, api],
    [{ [firebase]: configured[firebase], [api]: '   ' }, api, firebase],
  ]) {
    it(`rechaza ${missing} ausente o en blanco`, () => {
      const result = check(variables);
      assert.equal(result.status, 1);
      assert.ok(result.stderr.includes(missing));
      assert.ok(!result.stderr.includes(present));
      assert.ok(!(result.stdout + result.stderr).includes(configured[present]));
    });
  }
});
